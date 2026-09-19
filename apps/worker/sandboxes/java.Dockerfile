FROM eclipse-temurin:21-jdk-jammy
RUN useradd -m sandbox
USER sandbox
WORKDIR /sandbox
