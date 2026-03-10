import pdfplumber
import re
from datetime import datetime
from typing import List
from models import Transaction
from parsers.base import IStatementParser


class HSBCParser(IStatementParser):
    """Parser for HSBC credit card statements.
    
    NOTE: HSBC statements are image-based PDFs (scanned). Standard text
    extraction via pdfplumber returns empty/unextractable content.
    
    To properly parse HSBC statements, OCR (e.g. pytesseract + Pillow)
    would be required. This parser attempts text extraction first, and
    falls back gracefully if no text is found.
    
    Future enhancement: Use pdf2image + pytesseract for OCR-based parsing.
    """
    def parse(self, filepath: str, password: str = None) -> List[Transaction]:
        transactions = []
        
        # HSBC format (if text were extractable):
        # DD Mon YYYY Description Amount
        # e.g. "15 Oct 2025 AMAZON.IN 1,234.56"
        pattern = re.compile(
            r'^(\d{2}\s+[A-Za-z]{3}\s+\d{4})\s+'  # date
            r'(.+?)\s+'                               # description
            r'([\d,]+\.\d{2})\s*$'                    # amount
        )
        
        try:
            with pdfplumber.open(filepath, password=password) as pdf:
                for page in pdf.pages:
                    text = page.extract_text()
                    if not text:
                        continue  # Image-based page, skip
                    
                    for line in text.split('\n'):
                        line = line.strip()
                        match = pattern.search(line)
                        if match:
                            date_str = match.group(1)
                            desc = match.group(2).strip()
                            amt_str = match.group(3).replace(',', '')
                            
                            try:
                                date_obj = datetime.strptime(date_str, "%d %b %Y").date()
                            except ValueError:
                                continue
                            
                            transactions.append(Transaction(
                                id="",
                                transaction_date=date_obj,
                                raw_merchant=desc[:100],
                                amount=float(amt_str),
                                net_amount=float(amt_str),
                                source_account="HSBC",
                                is_excluded=False
                            ))
        except Exception:
            pass  # Encrypted or corrupted PDF
        
        if not transactions:
            # Log that OCR would be needed — this is expected for HSBC
            pass
        
        return transactions
