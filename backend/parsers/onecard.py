import pdfplumber
import re
from datetime import datetime
from typing import List
from models import Transaction
from parsers.base import IStatementParser


class OneCardParser(IStatementParser):
    def parse(self, filepath: str, password: str = None) -> List[Transaction]:
        transactions = []
        year = datetime.now().year
        pattern = re.compile(r'^(\d{2}\s+[A-Za-z]{3})\s+(.+?)\s+([a-zA-Z\s&]+)\s+(?:[A-Z_]+\s+)?([\d,]+\.\d{2})\s+([\d,]+\.\d{2})\s*(Dr|Cr)?$')
        
        with pdfplumber.open(filepath, password=password) as pdf:
            first_page_text = pdf.pages[0].extract_text()
            header_match = re.search(r'(\d{4})', first_page_text)
            if header_match:
                year = int(header_match.group(1))

            for page in pdf.pages:
                text = page.extract_text()
                if not text: continue
                
                for line in text.split('\n'):
                    match = pattern.search(line.strip())
                    if match:
                        date_part = match.group(1)
                        desc = match.group(2).strip()
                        amt_raw = float(match.group(4).replace(',', ''))
                        txn_type = match.group(6) if match.group(6) else "Dr"
                        
                        try:
                            date_str = f"{date_part} {year}"
                            date_obj = datetime.strptime(date_str, "%d %b %Y").date()
                        except ValueError:
                            continue

                        upper_desc = desc.upper()
                        is_excluded = False
                        is_cashback = False
                        final_amt = amt_raw

                        if txn_type == "Cr":
                            # 1. CC Payment (Exclude)
                            if "PAYMENT" in upper_desc and "RECEIVED" in upper_desc:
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
                            source_account="OneCard",
                            is_excluded=is_excluded,
                            is_cashback=is_cashback
                        ))
        return transactions
