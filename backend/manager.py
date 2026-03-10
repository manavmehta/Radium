import hashlib
from typing import List
from sqlalchemy.orm import Session
from models import Transaction
from providers import IStatementProvider
from parsers.base import StatementParserFactory
from categorizer import Categorizer

class TransactionManager:
    def __init__(self, session: Session, factory: StatementParserFactory, categorizer: Categorizer):
        self.session = session
        self.factory = factory
        self.categorizer = categorizer
        
    def _generate_transaction_id(self, date, amount, raw_merchant, source_account) -> str:
        """Hash to prevent duplicate insertions of the same transaction."""
        raw = f"{date}_{amount}_{raw_merchant}_{source_account}"
        return hashlib.sha256(raw.encode('utf-8')).hexdigest()

    def ingest_from_provider(self, provider: IStatementProvider):
        """Orchestrates fetching PDFs, parsing them, categorizing, and saving to DB."""
        new_transactions_count = 0
        
        for statement_meta in provider.get_statements():
            folder_name = statement_meta['folder_name']
            parser = self.factory.get_parser(folder_name)
            
            if not parser:
                print(f"No parser found for folder: {folder_name}")
                continue
                
            print(f"Parsing {statement_meta['filename']} using {parser.__class__.__name__}")
            try:
                # 1. Parse PDF
                parsed_txs = parser.parse(statement_meta['path'], statement_meta['password'])
                
                # 2. Process and Save
                for tx in parsed_txs:
                    # Generate ID
                    tx_id = self._generate_transaction_id(
                        tx.transaction_date, 
                        tx.amount, 
                        tx.raw_merchant, 
                        folder_name # Using folder as logical source account
                    )
                    
                    # Check if exists
                    existing = self.session.query(Transaction).filter_by(id=tx_id).first()
                    if existing:
                        continue # Skip duplicate
                        
                    # Categorize
                    cat_result = self.categorizer.categorize_merchant(tx.raw_merchant)
                    
                    # Create DB model
                    db_tx = Transaction(
                        id=tx_id,
                        transaction_date=tx.transaction_date,
                        raw_merchant=tx.raw_merchant,
                        amount=tx.amount,
                        net_amount=tx.amount, # Default net is full amount
                        source_account=folder_name,
                        is_excluded=tx.is_excluded # Parser might set this (e.g., if it says "Credit Card Bill")
                    )
                    
                    self.session.add(db_tx)
                    new_transactions_count += 1
                    
                self.session.commit()
            except Exception as e:
                print(f"Error processing {statement_meta['filename']}: {str(e)}")
                self.session.rollback()
                
        return new_transactions_count
