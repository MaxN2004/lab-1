from io import StringIO

from django.core.management import call_command
from django.test import TestCase


class SchemaContractTest(TestCase):
    def test_schema_has_no_warnings(self):
        out = StringIO()
        err = StringIO()
        try:
            call_command(
                "spectacular",
                "--validate",
                "--fail-on-warn",
                "--file",
                "/tmp/schema.yml",
                stdout=out,
                stderr=err,
            )
        except SystemExit:
            self.fail(f"spectacular --fail-on-warn failed:\n{err.getvalue()}")
        self.assertNotIn("Warning", err.getvalue())
