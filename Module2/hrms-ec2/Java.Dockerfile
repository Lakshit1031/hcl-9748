FROM maven:3.9.11-eclipse-temurin-21 AS build
ARG MODULE
WORKDIR /project
COPY ${MODULE}/pom.xml ./pom.xml
COPY ${MODULE}/src ./src
RUN mvn -B -ntp clean compile jar:jar spring-boot:repackage -Djava.version=21 -Dmaven.compiler.release=21 && \
    find target -maxdepth 1 -name '*.jar' -exec cp {} /app.jar \;

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app.jar /app/app.jar
USER 10001
ENTRYPOINT ["java","-jar","/app/app.jar"]
