from __future__ import annotations

import asyncio
import os
from pathlib import Path
import subprocess

from ouranos import current_app
from ouranos.core.config import ConfigDict, get_base_dir
from ouranos.sdk import Functionality

from ouranos_frontend.config import Config
from ouranos_frontend import consts


class Frontend(Functionality):
    SHUTDOWN_TIMEOUT = 5.0

    def __init__(self, config: ConfigDict, **kwargs):
        super().__init__(config, **kwargs)
        self.subprocess: subprocess.Popen | None = None
        self.frontend_dir = self._get_frontend_dir().absolute()

    @staticmethod
    def _get_frontend_dir() -> Path:
        # Check if the env var "OURANOS_FRONTEND_DIR" should be used
        frontend_dir_var = os.environ.get("OURANOS_FRONTEND_DIR")
        if frontend_dir_var is not None:
            frontend_dir = Path(frontend_dir_var)
            if frontend_dir.exists():
                return frontend_dir
        # Try to use the default case
        base_dir = get_base_dir()
        frontend_dir = base_dir / "lib/ouranos-frontend"
        if frontend_dir.exists():
            return frontend_dir
        # Try to find the dir from the package
        this_dir = Path(__file__).absolute().parent
        frontend_dir = this_dir.parents[1]
        if frontend_dir.exists():
            return frontend_dir
        raise ValueError("Cannot find the frontend end directory")

    def _patch_dotenv(self) -> None:
        # App mode
        app_mode: str
        if current_app.config["DEVELOPMENT"]:
            app_mode = "development"
        elif current_app.config["TESTING"]:
            app_mode = "testing"
        else:
            app_mode = "production"
        # API URLs
        backend_url = current_app.config.get("BACKEND_URL")
        if not backend_url:
            backend_url = Config().BACKEND_URL
        api_url_local = current_app.config.get("API_URL_LOCAL")
        if not api_url_local:
            api_url_local = Config().API_URL_LOCAL
        # Patch the dotenv file
        with open(self.frontend_dir / ".env", "w") as f:
            f.write(f'PUBLIC_APP_MODE = "{app_mode}"\n')
            f.write(f'PUBLIC_BACKEND_URL = "{backend_url}"\n')
            f.write(f'PUBLIC_LOCAL_API_URL = "{api_url_local}"\n')
            f.write(f'PUBLIC_REST_CONTRACT = "{consts.REST_CONTRACT}"\n')
            f.write(f'PUBLIC_SOCKETIO_CONTRACT = "{consts.SOCKETIO_CONTRACT}"\n')

    async def startup(self) -> None:
        self._patch_dotenv()
        host = current_app.config.get("FRONTEND_HOST", Config.FRONTEND_HOST)
        port = current_app.config.get("FRONTEND_PORT", Config.FRONTEND_PORT)
        frontend_hosts = current_app.config.get("FRONTEND_ALLOWED_HOSTS", Config.FRONTEND_ALLOWED_HOSTS)
        env = {
            **os.environ,
            "OURANOS_FRONTEND_ALLOWED_HOSTS": str(frontend_hosts),
        }
        if current_app.config["DEVELOPMENT"]:
            cmd = [
                str(self.frontend_dir/"node_modules/.bin/vite"),
                "dev",
                "--host", str(host),
                "--port", str(port),
            ]
            self.logger.info(
                f"Vite development server running on http://{host}:{port} "
                "(Press CTRL+C to quit)"
            )
        else:
            # `adapter-node` is configured through env vars
            env["HOST"] = str(host)
            env["PORT"] = str(port)
            cmd = [
                "node",
                str(self.frontend_dir/"build"),
            ]
            self.logger.info(
                f"Node running on http://{host}:{port} (Press CTRL+C to quit)"
            )
        self.subprocess = subprocess.Popen(cmd, env=env, cwd=str(self.frontend_dir))

    def _stop_subprocess(self) -> None:
        """Terminate the frontend process group and reap the child process."""
        process = self.subprocess
        assert process is not None
        process.terminate()
        try:
            process.wait(timeout=self.SHUTDOWN_TIMEOUT)
        except subprocess.TimeoutExpired:
            self.logger.warning(
                f"The frontend process did not stop within "
                f"{self.SHUTDOWN_TIMEOUT} s, killing it."
            )
            process.kill()
            process.wait()

    async def shutdown(self) -> None:
        if self.subprocess is None:
            return
        # `Popen.wait()` is blocking, run it in a thread to keep the event loop
        # free while the other functionalities shut down
        await asyncio.to_thread(self._stop_subprocess)
        self.subprocess = None
