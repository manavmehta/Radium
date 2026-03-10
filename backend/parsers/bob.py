import pdfplumber
import re
from datetime import datetime
from typing import List
from models import Transaction
from parsers.base import IStatementParser


class BOBCardParser(IStatementParser):
    """Parser for Bank of Baroda (BOB) Eterna / RuPay credit card statements."""
    def parse(self, filepath: str, password: str = None) -> List[Transaction]:
        transactions = []
        # Format from dump.txt:
        # 14/02/2026 F71689 SHILTON HOSPITALITY PR 356 696 INR 4,639.00 4,639.00 DR
        # 09/01/2026 BBPS-PAYMENT INR 2.00 2.00 CR
        pattern = re.compile(
            r'^(\d{2}/\d{2}/\d{4})\s+'     # date
            r'(.+?)\s+'                      # description (non-greedy)
            r'(?:INR|USD|EUR|GBP)\s+'        # currency marker
            r'([\d,]+\.\d{2})\s+'            # amount
            r'([\d,]+\.\d{2})\s+'            # running total
            r'(DR|CR)\s*$'                   # type
        )

        with pdfplumber.open(filepath, password=password) as pdf:
            for page in pdf.pages:
                text = page.extract_text()
                if not text:
                    continue

                for line in text.split('\n'):
                    line = line.strip()
                    if 'GST FEES' in line or 'Page ' in line:
                        continue

                    match = pattern.search(line)
                    if match:
                        date_str = match.group(1)
                        desc = match.group(2).strip()
                        amt_str = match.group(3).replace(',', '')
                        txn_type = match.group(5)

                        if txn_type == 'CR':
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
                            source_account="BOB Eterna",
                            is_excluded=False
                        ))
        return transactions
