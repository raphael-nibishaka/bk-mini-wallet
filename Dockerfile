FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY wallet.py server.py ./
COPY data/ ./data/
COPY web/ ./web/
COPY tests/ ./tests/
USER 10001:10001
EXPOSE 8000
CMD ["python", "server.py", "--host", "0.0.0.0", "--port", "8000"]
