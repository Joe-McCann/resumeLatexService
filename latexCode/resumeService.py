import json

class Resume:
    sections = []

    def __init__(self, json_file):
        with open(json_file, 'r') as file:
            resume_json = file.read()
        resume_data = json.loads(resume_json)
        self.sections = resume_data["sections"]

    def generate_latex(self, filename="generated.tex"):
        with open(filename, 'w') as generated_file:
            with open("template_code/headers.tex", 'r') as header_file:
                generated_file.write(header_file.read())

            generated_file.write("\\begin{document}\n")
            for section in self.sections:
                generated_file.write("\\input{../template_code/" + section + ".tex}\n")
            generated_file.write("\\end{document}\n")