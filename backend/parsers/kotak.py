import pdfplumber
import re
from datetime import datetime
from typing import List
from models import Transaction
from parsers.base import IStatementParser


class KotakBankParser(IStatementParser):
    def parse(self, filepath: str, password: str = None) -> List[Transaction]:
        transactions = []
        
        with pdfplumber.open(filepath, password=password) as pdf:
            for page in pdf.pages:
                text = page.extract_text()
                if not text: continue
                
                for line in text.split('\n'):
                    # Regex to find: Date, Description, Debit, Credit
                    match = re.search(r'^\d+\s+(\d{2}\s+[A-Za-z]{3}\s+\d{4})\s+(.+?)\s+([\d,]+\.\d{2}|-)\s+([\d,]+\.\d{2}|-)?', line)
                    if match:
                        date_str = match.group(1)
                        desc = match.group(2).strip()
                        dr_val = match.group(3).replace(',', '')
                        cr_val = match.group(4).replace(',', '') if match.group(4) else ""
                        
                        try:
                            date_obj = datetime.strptime(date_str, "%d %b %Y").date()
                        except ValueError:
                            continue

                        upper_desc = desc.upper()
                        is_excluded = False
                        is_cashback = False
                        
                        # Case 1: Debit (Spending)
                        if dr_val and dr_val != "-":
                            amt = float(dr_val)
                            # Exclude CC Payments
                            if "CREDIT CARD" in upper_desc or "CC PAYMENT" in upper_desc or "BILL DESK" in upper_desc:
                                continue
                            
                            transactions.append(Transaction(
                                id="",
                                transaction_date=date_obj,
                                raw_merchant=desc[:100],
                                amount=amt,
                                net_amount=amt,
                                source_account="Kotak Bank",
                                is_excluded=is_excluded,
                                is_cashback=is_cashback
                            ))
                        
                        # Case 2: Credit (Inflow)
                        elif cr_val and cr_val != "-":
                            amt = float(cr_val)
                            
                            # Skip Salary
                            if "SALARY" in upper_desc:
                                continue
                            
                            # Skip CC Payment refunds TO bank (if any) or just treat as refund
                            # Usually bank credits are refunds or transfers.
                            # We'll treat credits that aren't salary as "Refunds" (negative spending)
                            
                            transactions.append(Transaction(
                                id="",
                                transaction_date=date_obj,
                                raw_merchant=desc[:100],
                                amount=amt,
                                net_amount=-amt, # Deduct from spend
                                source_account="Kotak Bank",
                                is_excluded=False,
                                is_cashback=False
                            ))
                            
        return transactions
