# GeneX

DNA sequence analysis app: a HTML/CSS/JavaScript frontend and a Java (Spring Boot) backend that stores results in Supabase PostgreSQL.

## Project structure

```
GeneX/
├── GeneX_VSCode_Project/              Frontend
│   ├── index.html                     Enter and analyse DNA sequences
│   ├── result.html                    Analysis results
│   ├── history.html                   Saved analyses
│   ├── css/style.css
│   └── js/script.js
└── GeneX_Java_Backend_Supabase/
    └── GeneX_Backend/                 Backend (Java 17, Spring Boot)
        ├── pom.xml
        ├── Dockerfile
        ├── schema.sql
        ├── README.md                  Backend setup and API details
        └── src/main/java/com/genex/backend/
            ├── GeneXBackendApplication.java
            ├── CorsConfig.java
            ├── ApiExceptionHandler.java
            ├── analysis/              AnalysisController, DnaAnalysisService, request/response
            └── record/                AnalysisRecord, MutationRecord, AnalysisRepository
```

## Run the backend

```bash
cd GeneX_Java_Backend_Supabase/GeneX_Backend
# set SUPABASE_DB_URL, SUPABASE_DB_USERNAME, SUPABASE_DB_PASSWORD first
./mvnw spring-boot:run        # Windows: mvnw.cmd spring-boot:run
```

The API runs at `http://localhost:8080/api/analyses`. See the backend README for full details.

## Run the frontend

Open `GeneX_VSCode_Project/index.html` with VS Code Live Server.

> Educational project, not a clinical diagnostic tool.
