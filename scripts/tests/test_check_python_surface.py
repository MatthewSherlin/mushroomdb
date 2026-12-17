"""Tests for scripts/check-python-surface.py. Run: python3 -m unittest scripts/tests/test_check_python_surface.py"""

from __future__ import annotations

import importlib.util
import io
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parent.parent.parent
spec = importlib.util.spec_from_file_location("check_python_surface", ROOT / "scripts" / "check-python-surface.py")
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)

STUB = '''
from typing import Any, overload

Row = dict[str, Any]
__version__: str

class KeyNotFound(RuntimeError):
    code: str
    key: str
    _private: int

class GraphDb:
    def __init__(self, path: str, *, read_only: bool = False) -> None: ...
    def __enter__(self) -> GraphDb: ...
    @staticmethod
    def open(path: str) -> GraphDb: ...
    @overload
    def query(self, cypher: str) -> list[Row]: ...
    @overload
    def query(self, cypher: str, params: dict[str, Any]) -> list[Row]: ...
    @property
    def path(self) -> str: ...
    def _hook(self) -> None: ...

def connect(url: str, *args: Any, **kwargs: Any) -> GraphDb: ...
'''


class Surface(unittest.TestCase):
    def test_it_lists_classes_members_and_every_parameter_name(self):
        self.assertEqual(
            gate.surface(STUB),
            [
                "GraphDb",
                "GraphDb.__init__",
                "GraphDb.__init__(path)",
                "GraphDb.__init__(read_only)",
                "GraphDb.open",
                "GraphDb.open(path)",
                "GraphDb.path",
                "GraphDb.query",
                "GraphDb.query(cypher)",
                "GraphDb.query(params)",
                "KeyNotFound",
                "KeyNotFound.code",
                "KeyNotFound.key",
                "Row",
                "connect",
                "connect(**kwargs)",
                "connect(*args)",
                "connect(url)",
            ],
        )


class Check(unittest.TestCase):
    def run_gate(self, stub: str, names: str | None, *argv: str) -> tuple[int, str]:
        with TemporaryDirectory() as tmp:
            gate.STUB = Path(tmp) / "mushroomdb.pyi"
            gate.NAMES = Path(tmp) / "public-names.txt"
            gate.ROOT = Path(tmp)
            gate.STUB.write_text(stub, encoding="utf-8")
            if names is not None:
                gate.NAMES.write_text(names, encoding="utf-8")
            out = io.StringIO()
            with redirect_stdout(out), redirect_stderr(out):
                code = gate.main(list(argv))
            if argv == ("--write",):
                out.write(gate.NAMES.read_text(encoding="utf-8"))
            return code, out.getvalue()

    def recorded(self) -> str:
        return gate.HEADER + "".join(f"{n}\n" for n in gate.surface(STUB))

    def test_an_unchanged_stub_passes(self):
        code, _ = self.run_gate(STUB, self.recorded())
        self.assertEqual(code, 0)

    def test_a_removed_method_fails(self):
        code, out = self.run_gate(STUB.replace("    @staticmethod\n    def open(path: str) -> GraphDb: ...\n", ""), self.recorded())
        self.assertEqual(code, 1)
        self.assertIn("removed or renamed: GraphDb.open", out)

    def test_a_renamed_keyword_argument_fails(self):
        code, out = self.run_gate(STUB.replace("read_only: bool", "readonly: bool"), self.recorded())
        self.assertEqual(code, 1)
        self.assertIn("removed or renamed: GraphDb.__init__(read_only)", out)
        self.assertIn("not listed: GraphDb.__init__(readonly)", out)

    def test_an_added_name_fails_until_it_is_listed(self):
        code, out = self.run_gate(STUB + "\nclass Extra: ...\n", self.recorded())
        self.assertEqual(code, 1)
        self.assertIn("not listed: Extra", out)

    def test_a_missing_list_fails(self):
        code, _ = self.run_gate(STUB, None)
        self.assertEqual(code, 1)

    def test_write_records_the_stub(self):
        code, out = self.run_gate(STUB, None, "--write")
        self.assertEqual(code, 0)
        self.assertIn("\nGraphDb.query(params)\n", out)


class RealTree(unittest.TestCase):
    def test_the_committed_list_is_current(self):
        fresh = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(fresh)
        with redirect_stdout(io.StringIO()):
            self.assertEqual(fresh.main([]), 0)


if __name__ == "__main__":
    unittest.main()
