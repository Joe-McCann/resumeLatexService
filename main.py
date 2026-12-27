from latexCode.rendered import Renderer
from latexCode.resumeService import Resume
import argparse

parser = argparse.ArgumentParser()
parser.add_argument("-f", "--filename", required=True)
args = parser.parse_args()
filename = args.filename

resume = Resume(filename)
resume.generate_latex("rendered_documents/resume.tex")

renderer = Renderer()
print(renderer.render_file("rendered_documents/resume.tex"))