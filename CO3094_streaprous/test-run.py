from apps.sampleapp import app
from daemon.backend import run_backend_standard

run_backend_standard('127.0.0.1', 2026, app.routes)