import pdfplumber
import re
from datetime import datetime
from typing import List
from models import Transaction
from parsers.base import IStatementParser


class HDFCCreditCardParser(IStatementParser):
    def parse(self, filepath: str, password: str = None) -> List[Transaction]:
        transactions = []
        with pdfplumber.open(filepath, password=password) as pdf:
            for page in pdf.pages:
                text = page.extract_text()
                if not text: continue
                
                for line in text.split('\n'):
                    if '|' in line and re.match(r'^\d{2}/\d{2}/\d{4}', line):
                        parts = line.split('|')
                        date_str = parts[0].strip()
                        rest = parts[1]
                        
                        amts = re.findall(r'([\d,]+\.\d{2})', rest)
                        if amts:
                            raw_amt = float(amts[-1].replace(',', ''))
                            is_credit = 'Cr' in rest or 'CR' in rest
                            
                            try:
                                date_obj = datetime.strptime(date_str, "%d/%m/%Y").date()
                            except:
                                continue
                                
                            desc = rest.split('C ')[0].split('D ')[0][6:].strip()
                            if not desc: desc = "Unknown HDFC Txn"
                            
                            # Filtering Logic
                            is_excluded = False
                            is_cashback = False
                            final_amt = raw_amt

                            if is_credit:
                                upper_desc = desc.upper()
                                # 1. CC Payment (Exclude)
                                if "PAYMENT RECEIVED" in upper_desc or "MOBILE BANKING PAYMENT" in upper_desc:
                                    continue
                                
                                # 2. Cashback (Exclude from spends, flag as cashback)
                                if "CASHBACK" in upper_desc or "REWARD" in upper_desc:
                                    is_excluded = True
                                    is_cashback = True
                                    final_amt = -raw_amt # Deduct from net
                                
                                # 3. Refund (Keep, deduct from net)
                                else:
                                    final_amt = -raw_amt

                            transactions.append(Transaction(
                                id="",
                                transaction_date=date_obj,
                                raw_merchant=desc[:100],
                                amount=raw_amt,
                                net_amount=final_amt,
                                source_account="HDFC Regalia",
                                is_excluded=is_excluded,
                                is_cashback=is_cashback
                            ))
        return transactions
class HDFCSavingsParser(IStatementParser):
    def parse(self, filepath: str, password: str = None) -> List[Transaction]:
        transactions = []
        last_balance = None
        
        # Regex to match HDFC Savings format (Date Narration Ref ValueDate Amount Balance)
        # Ex: 01/08/22 UPI-SWIGGY-... 0000221313266632 01/08/22 181.00 69,930.52
        line_pattern = re.compile(r'^(\d{2}/\d{2}/\d{2})\s+(.+?)\s+(\d{10,})\s+(\d{2}/\d{2}/\d{2})\s+([\d,]+\.\d{2})\s+([\d,]+\.\d{2})')
        
        with pdfplumber.open(filepath, password=password) as pdf:
            for page in pdf.pages:
                text = page.extract_text()
                if not text: continue
                
                lines = text.split('\n')
                for line in lines:
                    match = line_pattern.search(line.strip())
                    if match:
                        date_str = match.group(1)
                        desc = match.group(2).strip()
                        raw_amt = float(match.group(5).replace(',', ''))
                        current_balance = float(match.group(6).replace(',', ''))
                        
                        try:
                            # dd/mm/yy -> 20yy
                            date_obj = datetime.strptime(date_str, "%d/%m/%y").date()
                        except:
                            continue
                        
                        # Use balance delta to determine if inflow or outflow
                        # If first transaction in file, we use a crude guess unless header found
                        is_outflow = True
                        if last_balance is not None:
                            is_outflow = current_balance < last_balance
                        
                        last_balance = current_balance
                        
                        upper_desc = desc.upper()
                        # Exclude Salary (Inflow)
                        if "SALARY" in upper_desc:
                            continue
                        
                        # Exclude CC Payments (Outflow)
                        if "CREDIT CARD" in upper_desc or "CC PAYMENT" in upper_desc or "BILL DESK" in upper_desc:
                            continue
                        
                        amt = raw_amt
                        net_amt = raw_amt if is_outflow else -raw_amt
                        
                        transactions.append(Transaction(
                            id="",
                            transaction_date=date_obj,
                            raw_merchant=desc[:100],
                            amount=amt,
                            net_amount=net_amt,
                            source_account="HDFC Savings",
                            is_excluded=False,
                            is_cashback=False
                        ))
        return transactions
