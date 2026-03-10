from typing import List
from models import Transaction
from parsers.base import IStatementParser


class GenericParser(IStatementParser):
    """Fallback parser that tries to guess lines."""
    def parse(self, filepath: str, password: str = None) -> List[Transaction]:
        return []
