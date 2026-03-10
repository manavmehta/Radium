import sys
import os
import json
import hashlib
from database import SessionLocal, init_db
from manager import TransactionManager
from parsers.base import parser_factory
from parsers.hdfc import HDFCCreditCardParser, HDFCSavingsParser
from parsers.kotak import KotakBankParser
from parsers.fi_money import FiMoneyParser
from parsers.sbi import SBICardParser
from parsers.kiwi import KiwiParser
from parsers.onecard import OneCardParser
from parsers.hsbc import HSBCParser
from parsers.bob import BOBCardParser
from categorizer import Categorizer
from providers import LocalFolderProvider
from models import Transaction as TxModel

# ── Colored Logging ──────────────────────────────────────────────
class Log:
    RESET  = "\033[0m"
    BOLD   = "\033[1m"
    GREEN  = "\033[92m"
    YELLOW = "\033[93m"
    RED    = "\033[91m"
    CYAN   = "\033[96m"
    DIM    = "\033[2m"

    @staticmethod
    def info(msg):
        print(f"{Log.GREEN}{Log.BOLD}[INFO]{Log.RESET}  {msg}")

    @staticmethod
    def warn(msg):
        print(f"{Log.YELLOW}{Log.BOLD}[WARN]{Log.RESET}  {msg}")

    @staticmethod
    def error(msg):
        print(f"{Log.RED}{Log.BOLD}[ERROR]{Log.RESET} {msg}")

    @staticmethod
    def skip(msg):
        print(f"{Log.DIM}[SKIP]{Log.RESET}  {Log.DIM}{msg}{Log.RESET}")

    @staticmethod
    def ok(msg):
        print(f"{Log.CYAN}{Log.BOLD}[OK]{Log.RESET}    {msg}")


# ── Ingestion Cache ──────────────────────────────────────────────
CACHE_FILE = os.path.join(os.path.dirname(__file__), ".ingestion_cache.json")

def _load_cache() -> dict:
    if os.path.exists(CACHE_FILE):
        with open(CACHE_FILE, "r") as f:
            return json.load(f)
    return {}

def _save_cache(cache: dict):
    with open(CACHE_FILE, "w") as f:
        json.dump(cache, f, indent=2)

def _file_hash(filepath: str) -> str:
    """SHA-256 hash of a file's contents for cache keying."""
    h = hashlib.sha256()
    with open(filepath, "rb") as f:
        for chunk in iter(lambda: f.read(8192), b""):
            h.update(chunk)
    return h.hexdigest()


# ── Parser Registration ─────────────────────────────────────────
parser_factory.register_parser("regalia", HDFCCreditCardParser)
parser_factory.register_parser("hdfc", HDFCCreditCardParser)
parser_factory.register_parser("hdfc_account", HDFCSavingsParser)
parser_factory.register_parser("kotak", KotakBankParser)
parser_factory.register_parser("kotak_account", KotakBankParser)
parser_factory.register_parser("sbi", SBICardParser)
parser_factory.register_parser("fi", FiMoneyParser)
parser_factory.register_parser("kiwi", KiwiParser)
parser_factory.register_parser("onecard", OneCardParser)
parser_factory.register_parser("hsbc", HSBCParser)
parser_factory.register_parser("bob", BOBCardParser)


# ── Main Ingestion ───────────────────────────────────────────────
def run_ingestion(target_directory: str):
    # Try the provided path first
    if not os.path.isdir(target_directory):
        parent_path = os.path.join("..", target_directory)
        if os.path.isdir(parent_path):
            target_directory = parent_path
        else:
            Log.error(f"'{target_directory}' is not a valid directory.")
            Log.error(f"Current Working Directory: {os.getcwd()}")
            Log.error("Please provide a valid path to your statements directory.")
            sys.exit(1)
        
    Log.info(f"Starting ingestion from: {target_directory}")
    
    # Ensure database tables exist if they were deleted
    init_db()
    
    cache = _load_cache()
    session = SessionLocal()
    categorizer = Categorizer(session)
    manager = TransactionManager(session, parser_factory, categorizer)
    
    provider = LocalFolderProvider(target_directory)
    
    total_new = 0
    skipped = 0
    errors = 0

    for statement_meta in provider.get_statements():
        filepath = statement_meta['path']
        filename = statement_meta['filename']
        folder_name = statement_meta['folder_name']
        
        # ── Cache Check ──
        file_key = _file_hash(filepath)
        if file_key in cache:
            Log.skip(f"Already ingested: {folder_name}/{filename}")
            skipped += 1
            continue
        
        # ── Parser Lookup ──
        parser = parser_factory.get_parser(folder_name)
        if not parser:
            Log.warn(f"No parser found for folder: {folder_name} ({filename})")
            errors += 1
            continue
        
        Log.info(f"Parsing {folder_name}/{filename} using {parser.__class__.__name__}")
        
        try:
            parsed_txs = parser.parse(filepath, statement_meta['password'])
            
            file_new = 0
            seen_ids = set()  # Track IDs within this file to avoid duplicates
            for tx in parsed_txs:
                tx_id = manager._generate_transaction_id(
                    tx.transaction_date, tx.amount, tx.raw_merchant, folder_name
                )
                
                # Skip if already seen in this batch
                if tx_id in seen_ids:
                    continue
                seen_ids.add(tx_id)
                
                existing = session.query(TxModel).filter_by(id=tx_id).first()
                if existing:
                    continue
                
                cat_result = categorizer.categorize_merchant(tx.raw_merchant)
                
                db_tx = TxModel(
                    id=tx_id,
                    transaction_date=tx.transaction_date,
                    raw_merchant=tx.raw_merchant,
                    amount=tx.amount,
                    net_amount=tx.net_amount,
                    source_account=folder_name,
                    is_excluded=tx.is_excluded,
                    is_cashback=tx.is_cashback
                )
                session.add(db_tx)
                file_new += 1
            
            session.commit()
            total_new += file_new
            
            Log.ok(f"  → {file_new} new transactions from {filename}")
            
        except Exception as e:
            Log.error(f"Error processing {filename}: {str(e)}")
            session.rollback()
            errors += 1

        # Always cache the file after processing (even on error or 0 txns)
        cache[file_key] = {
            "file": f"{folder_name}/{filename}",
            "transactions": file_new if 'file_new' in dir() else 0
        }
    
    _save_cache(cache)
    
    print()
    Log.info("═══ Ingestion Complete ═══")
    Log.info(f"  New transactions:  {total_new}")
    Log.info(f"  Files skipped:     {skipped}")
    if errors:
        Log.warn(f"  Errors/warnings:   {errors}")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        Log.error("Usage: python ingest.py /path/to/statements/directory")
        sys.exit(1)
        
    run_ingestion(sys.argv[1])
