import pdfplumber
import re
from datetime import datetime
from typing import List
from models import Transaction
from parsers.base import IStatementParser


class KiwiParser(IStatementParser):
    """Parser for Kiwi (Yes Bank) debit card statements."""
    def parse(self, filepath: str, password: str = None) -> List[Transaction]:
        transactions = []
        pattern = re.compile(r'^(\d{2}/\d{2}/\d{4})\s+(.+?)\s+([a-zA-Z\s&]+)\s+([\d,]+\.\d{2})\s+(Dr|Cr)$')
        
        with pdfplumber.open(filepath, password=password) as pdf:
            for page in pdf.pages:
                text = page.extract_text()
                if not text: continue
                
                for line in text.split('\n'):
                    match = pattern.search(line.strip())
                    if match:
                        date_str = match.group(1)
                        desc = match.group(2).strip()
                        cat_hint = match.group(3).strip()
                        amt_str = match.group(4).replace(',', '')
                        txn_type = match.group(5)
                        
                        if txn_type == 'Cr':
                            continue
                            
                        try:
                            date_obj = datetime.strptime(date_str, "%d/%m/%Y").date()
                        except ValueError:
                            continue
                            
                        transactions.append(Transaction(
                            id="",
                            transaction_date=date_obj,
                            raw_merchant=desc[:100],
                            amount=float(amt_str),
                            net_amount=float(amt_str),
                            source_account="Kiwi",
                            is_excluded=False
                        ))
        return transactions
