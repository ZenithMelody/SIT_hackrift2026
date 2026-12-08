script.js : Sends the upload files and selected language

server.py recieves requests from the website

translator.py: Extracts text and translates it using your exisitng Azure code

how to start the web
python -m uvicorn server:app --app-dir backend --reload