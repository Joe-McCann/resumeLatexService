import subprocess

class Renderer:

    def render_file(self, filename):
        res = subprocess.run(["latexmk", "-pdf", "-cd", "-interaction=nonstopmode", "-halt-on-error", "-file-line-error", filename])
        return res