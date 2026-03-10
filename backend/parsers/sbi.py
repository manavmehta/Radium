import pdfplumber
import re
from datetime import datetime
from typing import List
from models import Transaction
from parsers.base import IStatementParser


class SBICardParser(IStatementParser):
    def parse(self, filepath: str, password: str = None) -> List[Transaction]:
        transactions = []
        pattern = re.compile(r'^(\d{2}\s+[A-Za-z]{3}\s+\d{2})\s+(.+?)\s+([\d,]+\.\d{2})\s+([CD])$')
        
        with pdfplumber.open(filepath, password=password) as pdf:
            for page in pdf.pages:
                text = page.extract_text()
                if not text: continue
                
                for line in text.split('\n'):
                    match = pattern.search(line.strip())
                    if match:
                        date_str = match.group(1)
                        desc = match.group(2).strip()
                        amt_raw = float(match.group(3).replace(',', ''))
                        txn_type = match.group(4) # C or D
                        
                        try:
                            date_obj = datetime.strptime(date_str, "%d %b %y").date()
                        except ValueError:
                            continue

                        upper_desc = desc.upper()
                        is_excluded = False
                        is_cashback = False
                        final_amt = amt_raw

                        if txn_type == 'C':
                            # 1. CC Payment (Exclude)
                            if "PAYMENT" in upper_desc or "TFR FROM" in upper_desc:
                                continue
                            
                            # 2. Cashback (Exclude, flag)
                            if "CASHBACK" in upper_desc or "REWARD" in upper_desc:
                                is_excluded = True
                                is_cashback = True
                                final_amt = -amt_raw
                            
                            # 3. Refund (Keep, deduct)
                            else:
                                final_amt = -amt_raw
                        
                        transactions.append(Transaction(
                            id="",
                            transaction_date=date_obj,
                            raw_merchant=desc[:100],
                            amount=amt_raw,
                            net_amount=final_amt,
                            source_account="SBI Card",
                            is_excluded=is_excluded,
                            is_cashback=is_cashback
                        ))
        return transactions
