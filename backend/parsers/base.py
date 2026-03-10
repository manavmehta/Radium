from abc import ABC, abstractmethod
from typing import List
from models import Transaction

class IStatementParser(ABC):
    """Abstract interface for all bank/card Parsers."""
    
    @abstractmethod
    def parse(self, filepath: str, password: str = None) -> List[Transaction]:
        """
        Parses a PDF file and returns a list of Transaction models.
        Must handle its own specific PDF layout format.
        """
        pass

class StatementParserFactory:
    """Factory to return the correct parser based on the folder name/institution."""
    
    def __init__(self):
        self._parsers = {}

    def register_parser(self, folder_pattern: str, parser_class: IStatementParser):
        """Registers a parser for a specific string pattern found in the folder name."""
        self._parsers[folder_pattern.lower()] = parser_class
        
    def get_parser(self, folder_name: str) -> IStatementParser:
        """Returns the appropriate parser or None if unsupported."""
        folder_name_lower = folder_name.lower()
        for pattern, parser_class in self._parsers.items():
            if pattern in folder_name_lower:
                return parser_class()
        return None

# Global factory instance to be populated
parser_factory = StatementParserFactory()
