import os
import pdfplumber

def dump_samples(base_dir, out_file):
    with open(out_file, 'w') as f:
        for root, dirs, files in os.walk(base_dir):
            if not files: continue
            
            # Find a pdf
            pdf_file = next((f for f in files if f.lower().endswith('.pdf')), None)
            if not pdf_file: continue
            
            # Find password
            password = None
            pw_path = os.path.join(root, "password.txt")
            if os.path.exists(pw_path):
                with open(pw_path, "r") as pf:
                    password = pf.read().strip()
            
            pdf_path = os.path.join(root, pdf_file)
            f.write(f"\n{'='*40}\nFOLDER: {os.path.basename(root)}\nFILE: {pdf_file}\nPWD: {password}\n{'='*40}\n")
            
            try:
                with pdfplumber.open(pdf_path, password=password) as pdf:
                    for i in range(min(2, len(pdf.pages))): # extracting max 2 pages
                        text = pdf.pages[i].extract_text()
                        f.write(f"--- PAGE {i} ---\n")
                        f.write(text if text else "[Empty/Unextractable]")
                        f.write("\n")
            except Exception as e:
                f.write(f"Error extracting: {e}\n")

if __name__ == "__main__":
    dump_samples("/Users/manavmehta/repos/Radium/statements", "/Users/manavmehta/repos/Radium/backend/dump.txt")
