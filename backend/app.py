import json
from pathlib import Path
from tempfile import TemporaryDirectory
from wsgiref.simple_server import make_server

import falcon
from jinja2 import UndefinedError

from latexCode.rendered import Renderer
from latexCode.resumeService import Resume


TEMPLATES = Path(__file__).resolve().parent / "template_code"

RESUME_TEMPLATES = {
    "MIT": TEMPLATES / "MIT",
}


def render_resume(data: dict, template: Path) -> bytes:
    with TemporaryDirectory() as directory:
        source = Path(directory) / "resume.json"
        tex = source.with_suffix(".tex")

        source.write_text(json.dumps(data), encoding="utf-8")

        resume = Resume(source, template_location=str(template))
        resume.generate_latex(str(tex))

        result = Renderer().render_file(str(tex))
        result.check_returncode()

        return tex.with_suffix(".pdf").read_bytes()


class ResumeResource:

    def on_post(self, req, resp):
        print("HELLO WORLD")
        name = req.get_param("template", default="MIT")

        if name not in RESUME_TEMPLATES:
            raise falcon.HTTPBadRequest(
                description="Unknown resume template."
            )

        if (req.content_type or "").split(";")[0].strip().lower() != "application/json":
            raise falcon.HTTPUnsupportedMediaType(
                description="Send application/json."
            )

        data = req.get_media()

        if not isinstance(data, dict) or not isinstance(data.get("sections"), list):
            raise falcon.HTTPBadRequest(
                description="Expected a resume with a sections array."
            )

        try:
            resp.data = render_resume(data, RESUME_TEMPLATES[name])
        except UndefinedError as exc:
            raise falcon.HTTPBadRequest(
                description="Missing template data."
            ) from exc

        resp.content_type = "application/pdf"
        resp.set_header("Content-Disposition", 'inline; filename="resume.pdf"')
        resp.set_header("Cache-Control", "no-store")


app = falcon.App()
app.add_route("/api/resumes/render", ResumeResource())


if __name__ == "__main__":
    with make_server("127.0.0.1", 8000, app) as server:
        print("Listening on http://127.0.0.1:8000")
        server.serve_forever()