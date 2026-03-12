build:

```
cd backend && mvn package -DskipTests
```

run:

```
export DB_NAME=asd
export DB_USER=asd
export DB_PASSWORD=asd
export SERVER_PORT=1337
export TRIVY_PATH=~/bin/trivy

java -jar sca-vuln-mgmt-1.0.0.jar
```
