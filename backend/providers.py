import os

class IStatementProvider:
    """Interface for statement providers."""
    def get_statements(self):
        """Returns completely ready-to-parse objects (e.g. decrypted buffers + metadata)."""
        pass

class LocalFolderProvider(IStatementProvider):
    """Recursively scans directories, reads password.txt, yields File metadata for parsers."""
    
    def __init__(self, root_dir: str):
        self.root_dir = root_dir

    def get_statements(self):
        """
        Yields dictionaries containing:
        - filename: str
        - path: str
        - password: str (None if no password.txt exists)
        - folder_name: str (Used by factory to determine bank/card)
        """
        for root, dirs, files in os.walk(self.root_dir):
            # Check for a password.txt file in the current directory
            password = None
            pw_path = os.path.join(root, "password.txt")
            if os.path.exists(pw_path):
                with open(pw_path, "r", encoding="utf-8") as f:
                    password = f.read().strip()
            
            # Identify valid PDFs
            folder_name = os.path.basename(root)
            for file in files:
                if file.lower().endswith('.pdf'):
                    yield {
                        "filename": file,
                        "path": os.path.join(root, file),
                        "password": password,
                        "folder_name": folder_name
                    }
