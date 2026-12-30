import json
from jinja2 import Environment, FileSystemLoader, StrictUndefined

LATEX_ESCAPES = str.maketrans({
    "\\": r"\textbackslash{}", "{": r"\{", "}": r"\}",
    "$": r"\$", "&": r"\&", "#": r"\#", "%": r"\%", "_": r"\_",
    "~": r"\textasciitilde{}", "^": r"\textasciicircum{}",
})
class Resume:

    def __init__(self, json_file, template_location="template_code/MIT"):
        with open(json_file, "r", encoding="utf-8") as file:
            self.resume_data = json.load(file)

        self.env = Environment(
            loader=FileSystemLoader(template_location),
            block_start_string=r"\BLOCK{",
            block_end_string="}",
            variable_start_string=r"\VAR{",
            variable_end_string="}",
            comment_start_string=r"\#{",
            comment_end_string="}",
            undefined=StrictUndefined,
            trim_blocks=True,
            lstrip_blocks=True,
            autoescape=False
        )

    def generate_latex(self, filename="generated.tex"):
        template = self.env.get_template("resume.tex.j2")

        latex = template.render(**self.resume_data)

        with open(filename, "w", encoding="utf-8") as file:
            file.write(latex)