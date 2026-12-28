import json

LATEX_ESCAPES = str.maketrans({
    "\\": r"\textbackslash{}", "{": r"\{", "}": r"\}",
    "$": r"\$", "&": r"\&", "#": r"\#", "%": r"\%", "_": r"\_",
    "~": r"\textasciitilde{}", "^": r"\textasciicircum{}",
})
class Resume:
    sections = []

    def __init__(self, json_file):
        with open(json_file, 'r') as file:
            resume_json = file.read()
        self.resume_data = json.loads(resume_json)
        self.sections = self.resume_data["sections"]

    

    def generate_work_experience(self, work_experience):
        lines = [r"\begin{workExperience}"]
        previous_employer = None

        for job_key in work_experience:
            job = self.resume_data["work_experience"][job_key]

            employer = job["employer"].translate(LATEX_ESCAPES)
            title = job["title"].translate(LATEX_ESCAPES)
            dates = job["dates"].translate(LATEX_ESCAPES)

            if employer != previous_employer:
                lines.append(rf"\employer{{{employer}}}{{}}")
                previous_employer = employer

            lines.append(rf"\position{{{title}}}{{{dates}}}")

            if job["bullets"]:
                lines.append(r"\begin{accomplishments}")

                for bullet in job["bullets"]:
                    text = bullet.translate(LATEX_ESCAPES)
                    lines.append(rf"\accomplishment{{{text}}}")

                lines.append(r"\end{accomplishments}")

        lines.append(r"\end{workExperience}")

        return "\n".join(lines)


    def generate_latex(self, filename="generated.tex"):
        with open(filename, 'w') as generated_file:
            with open("template_code/headers.tex", 'r') as header_file:
                generated_file.write(header_file.read())

            generated_file.write("\\begin{document}\n")
            for section_object in self.sections:
                section = section_object["type"]
                if section == "work_experience":
                    generated_file.write(self.generate_work_experience(section_object["items"]))
                else:
                    generated_file.write("\\input{../template_code/" + section + ".tex}\n")
            generated_file.write("\\end{document}\n")