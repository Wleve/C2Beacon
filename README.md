
# C2 Beacon

## Overview

C2 Beacon is a security research project for studying command-and-control detection in isolated, authorized environments.
This project is based off of the cybersecurity learning project repository from @YTSHAZI on github. Repository can be found here: [Repository](https://github.com/YTSHAZI/c2-beacon/tree/main)

## Features

- Persistent, bidirectional communication over WebSockets
- REST endpoints (FastAPI) for creating tasks and fetching results
- Async SQLite persistence with `aiosqlite`
- Task tracking with unique task IDs, outputs, and errors
- One-command startup with Docker Compose

## Tech Stack
 
| Layer    | Technology                                      |
|----------|-------------------------------------------------|
| Backend  | FastAPI, aiosqlite, Pydantic, Uvicorn           |
| Frontend | React 19, TypeScript, Vite, Zustand, Zod        |
| Infra    | Docker, Docker Compose                          |

## Quick Start
 
```bash
docker compose up -d --build 
python beacon/beacon.py
```

Access the operator dashboard at http://localhost:5173/

From there, select the beacon from the list you'd like to run commands from, and issue commands using the prompt.

## Available commands 
Currently this application supports 3 commands to showcase understanding of the system.

```
sysinfo
```
Returns system information such as memory usage, drive space, etc.
```
shell [args]
```
can run shell commands on the operating system through [args]
```
screenshot
```
Takes a screenshot of the devices monitors and displays it to the operator 

### More functions are planned to be added in the future


## Prerequisites
 
- Python 3.10+
- Node.js 18+ and npm


## Project status

Implementation details, requirements, and usage instructions will be added here when available.

