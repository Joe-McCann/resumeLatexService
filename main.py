from latexCode.rendered import Renderer
import argparse

parser = argparse.ArgumentParser()
parser.add_argument("-f", "--filename", required=True)
args = parser.parse_args()
filename = args.filename

renderer = Renderer()
print(renderer.render_file(filename))