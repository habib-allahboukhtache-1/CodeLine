FROM gcc:12
RUN useradd -m sandbox
USER sandbox
WORKDIR /sandbox
