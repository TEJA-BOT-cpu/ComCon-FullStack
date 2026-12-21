@REM Licensed to the Apache Software Foundation (ASF) under one
@REM or more contributor license agreements.
@echo off
setlocal

if not defined JAVA_HOME (
  if exist "C:\Program Files\Java\jdk-21.0.11\bin\java.exe" (
    set "JAVA_HOME=C:\Program Files\Java\jdk-21.0.11"
  )
)

set "WRAPPER_DIR=%~dp0.mvn\wrapper"
set "PROPS_FILE=%WRAPPER_DIR%\maven-wrapper.properties"
set "DIST_URL="
for /f "usebackq tokens=1,* delims==" %%A in ("%PROPS_FILE%") do (
  if "%%A"=="distributionUrl" set "DIST_URL=%%B"
)

if "%MAVEN_USER_HOME%"=="" set "MAVEN_USER_HOME=%USERPROFILE%\.m2"
set "WRAPPER_DISTS=%MAVEN_USER_HOME%\wrapper\dists\apache-maven-3.9.9"
set "MVN_EXE=%WRAPPER_DISTS%\apache-maven-3.9.9\bin\mvn.cmd"

if not exist "%MVN_EXE%" (
  echo Downloading Apache Maven 3.9.9 via Maven Wrapper...
  if not exist "%WRAPPER_DISTS%" mkdir "%WRAPPER_DISTS%"
  where curl.exe >nul 2>&1
  if %ERRORLEVEL%==0 (
    curl.exe -fsSL "%DIST_URL%" -o "%WRAPPER_DISTS%\maven.zip"
    powershell -NoProfile -ExecutionPolicy Bypass -Command "Expand-Archive -Path '%WRAPPER_DISTS%\maven.zip' -DestinationPath '%WRAPPER_DISTS%' -Force; Remove-Item '%WRAPPER_DISTS%\maven.zip'"
  ) else (
    powershell -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; $ProgressPreference='SilentlyContinue'; Invoke-WebRequest -UseBasicParsing -Uri '%DIST_URL%' -OutFile '%WRAPPER_DISTS%\maven.zip'; Expand-Archive -Path '%WRAPPER_DISTS%\maven.zip' -DestinationPath '%WRAPPER_DISTS%' -Force; Remove-Item '%WRAPPER_DISTS%\maven.zip'"
  )
)

if not exist "%MVN_EXE%" (
  echo ERROR: Failed to provision Maven at %MVN_EXE%
  exit /b 1
)

call "%MVN_EXE%" %*
endlocal & exit /b %ERRORLEVEL%
