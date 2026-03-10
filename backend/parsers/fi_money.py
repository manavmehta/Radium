import pdfplumber
import re
from datetime import datetime
from typing import List
from models import Transaction
from parsers.base import IStatementParser


class FiMoneyParser(IStatementParser):
    """Parser for Fi Money (Federal Bank) savings account statements.
    
    Format (multi-line per transaction):
        19 Sep
        UPIOUT/326220810469/v.mutturaju@ybl/Hlasses/0
                                                        100.00  10,000.00
        000
    
    Each transaction block starts with a date line (DD Mon), followed by
    a description line, then an amount + balance line.
    """
    def parse(self, filepath: str, password: str = None) -> List[Transaction]:
        transactions = []
        
        with pdfplumber.open(filepath, password=password) as pdf:
            # Try to extract year from the first page header
            # "Account Statement • 1 August 2023 to 9 March 2026"
            base_year = datetime.now().year
            first_text = pdf.pages[0].extract_text() if pdf.pages else ""
            year_match = re.search(r'(\d{1,2}\s+\w+\s+(\d{4}))\s+to\s+(\d{1,2}\s+\w+\s+(\d{4}))', first_text or "")
            start_year = int(year_match.group(2)) if year_match else base_year
            end_year = int(year_match.group(4)) if year_match else base_year
            
            current_year = start_year
            prev_month = 0
            
            for page in pdf.pages:
                text = page.extract_text()
                if not text:
                    continue
                
                lines = text.split('\n')
                i = 0
                while i < len(lines):
                    line = lines[i].strip()
                    
                    # Match date header: "19 Sep" or "1 Oct" (day + month, no year)
                    date_match = re.match(r'^(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$', line)
                    if date_match:
                        day = int(date_match.group(1))
                        month_str = date_match.group(2)
                        
                        # Determine year by tracking month progression
                        month_num = datetime.strptime(month_str, "%b").month
                        if month_num < prev_month:
                            current_year += 1
                        prev_month = month_num
                        
                        try:
                            current_date = datetime.strptime(f"{day} {month_str} {current_year}", "%d %b %Y").date()
                        except ValueError:
                            i += 1
                            continue
                        
                        # Now scan subsequent lines for transactions under this date
                        i += 1
                        while i < len(lines):
                            txn_line = lines[i].strip()
                            
                            # Stop if we hit a new date header or page footer
                            if re.match(r'^\d{1,2}\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$', txn_line):
                                break
                            if 'CONTACT US' in txn_line or 'PAGE' in txn_line or 'Account No' in txn_line:
                                i += 1
                                continue
                            if txn_line.startswith('5AM') or txn_line.startswith('Day/Night'):
                                i += 1
                                continue
                            
                            # Look for transaction description lines
                            # They typically start with UPI, IFN, SBINT, NEFT, IMPS, etc.
                            desc_match = re.match(r'^(UPI(?:OUT|IN)?|IFN|SBINT|NEFT|IMPS|POS|ATM|NWD)[\/:].+', txn_line)
                            if desc_match:
                                desc = txn_line
                                
                                # Next line(s) might have amount + balance, or continuation
                                # Amount pattern: number at end of a line, possibly with balance
                                amount = None
                                
                                # Check next few lines for amounts
                                j = i + 1
                                while j < len(lines) and j <= i + 3:
                                    next_line = lines[j].strip()
                                    # Line with just amounts: "100.00 10,000.00" or just "100.00"
                                    amt_match = re.match(r'^([\d,]+\.\d{2})\s+([\d,]+\.\d{2})$', next_line)
                                    if amt_match:
                                        amount = float(amt_match.group(1).replace(',', ''))
                                        i = j
                                        break
                                    # Single amount at end of description continuation
                                    single_amt = re.search(r'([\d,]+\.\d{2})\s+([\d,]+\.\d{2})$', next_line)
                                    if single_amt:
                                        amount = float(single_amt.group(1).replace(',', ''))
                                        # Check if desc line itself had amount
                                        i = j
                                        break
                                    j += 1
                                
                                if amount is None:
                                    # Try to find amount on the description line itself
                                    inline_amt = re.search(r'([\d,]+\.\d{2})\s+([\d,]+\.\d{2})$', txn_line)
                                    if inline_amt:
                                        amount = float(inline_amt.group(1).replace(',', ''))
                                        desc = txn_line[:inline_amt.start()].strip()
                                
                                if amount and amount > 0:
                                    # Determine if this is an outflow (UPIOUT, NWD, POS) or inflow (UPI IN, IFN inward)
                                    is_inflow = desc.startswith('UPI IN') or desc.startswith('IFN/')
                                    
                                    if not is_inflow:
                                        # Clean description
                                        clean_desc = desc.split('/')[1] if '/' in desc and len(desc.split('/')) > 1 else desc
                                        clean_desc = clean_desc[:100]
                                        
                                        transactions.append(Transaction(
                                            id="",
                                            transaction_date=current_date,
                                            raw_merchant=clean_desc,
                                            amount=amount,
                                            net_amount=amount,
                                            source_account="Fi Money",
                                            is_excluded=False
                                        ))
                            i += 1
                    else:
                        i += 1
        
        return transactions
