#
# Copyright (C) 2026 pdnguyen of HCMC University of Technology VNU-HCM.
# All rights reserved.
# This file is part of the CO3093/CO3094 course,
# and is released under the "MIT License Agreement". Please see the LICENSE
# file that should have been included as part of this package.
#
# StreapRous release
#
# The authors hereby grant to Licensee personal permission to use
# and modify the Licensed Source Code for the sole purpose of studying
# while attending the course
#


"""
app.sampleapp
~~~~~~~~~~~~~~~~~

"""

import sys
import os
import importlib.util
import json
import time

from   daemon import StreapRous
from threading import Lock

app = StreapRous()

messages = []
messages_lock = Lock()
users = {}
users_lock = Lock()
USER_TIMEOUT = 30

@app.route('/login', methods=['POST'])
def login(headers="guest", body="anonymous"):
    """
    Handle user login via POST request.

    This route simulates a login process and prints the provided headers and body
    to the console.

    :param headers (str): The request headers or user identifier.
    :param body (str): The request body or login payload.
    """
    print("[SampleApp] Logging in {} to {}".format(headers, body))
    data = {"message": "Welcome to the RESTful TCP WebApp"}

    # Convert to JSON string
    json_str = json.dumps(data)
    return (json_str.encode("utf-8"))

@app.route("/echo", methods=["POST"])
def echo(headers="guest", body="anonymous"):
    print("[SampleApp] received body {}".format(body))

    try:
        message = json.loads(body)
        data = {"received": message }
        # Convert to JSON string
        json_str = json.dumps(data)
        return (json_str.encode("utf-8"))
    except json.JSONDecodeError:
        data = {"error": "Invalid JSON"}
        # Convert to JSON string
        json_str = json.dumps(data)
        return (json_str.encode("utf-8"))


@app.route('/hello', methods=['PUT'])
async def hello(headers, body):
    """
    Handle greeting via PUT request.

    This route prints a greeting message to the console using the provided headers
    and body.

    :param headers (str): The request headers or user identifier.
    :param body (str): The request body or message payload.
    """
    print("[SampleApp] ['PUT'] **ASYNC** Hello in {} to {}".format(headers, body))
    data =  {"id": 1, "name": "Alice", "email": "alice@example.com"}

    # Convert to JSON string
    json_str = json.dumps(data)
    return (json_str.encode("utf-8"))

@app.route('/api/send', methods=['POST'])
def send_message(headers, body):
    data = json.loads(body)
    with messages_lock:
        if data["type"] == "group":
            messages.append({
                "type": "group",
                "room": data["room"],
                "sender": data["sender"],
                "text": data["text"]
            })
        elif data["type"] == "private":
            message ={
                "type": "private",
                "sender": data["sender"],
                "receiver": data["receiver"],
                "text": data["text"]
            }
            messages.append(message)
        else:
            return json.dumps({"error": "Invalid message type"}).encode("utf-8")

    return json.dumps({
        "status": "success"
    }).encode("utf-8")


@app.route("/api/users/register", methods=["POST"])
def register_user(headers, body):
    data = json.loads(body)
    username = data.get("username", "").strip()

    if not username:
        return json.dumps({"error": "Invalid username"}).encode("utf-8")

    with users_lock:
        users[username] = time.monotonic()

    return json.dumps({"status": "success"}).encode("utf-8")


@app.route("/api/users", methods=["GET"])
def get_users(headers, body):
    now = time.monotonic()

    with users_lock:
        expired = [
            name for name, last_seen in users.items()
            if now - last_seen > USER_TIMEOUT
        ]

        for name in expired:
            del users[name]

        active_users = sorted(users.keys())

    return json.dumps({"users": active_users}).encode("utf-8")



@app.route("/api/group/messages", methods=["GET"])
def get_messages(headers, body):
    with messages_lock:
        data = [
            msg for msg in messages
            if msg.get("type") == "group"
        ]

    return json.dumps({
        "messages": data
    }).encode("utf-8")

@app.route("/api/private/messages", methods=["POST"])
def get_private_message(headers, body):
    try:
        data = json.loads(body)
        username = data["username"]
        peer = data["peer"]
        with messages_lock:
            result = [
                msg for msg in messages
                if msg.get("type") == "private"
                and (
                    (msg.get("sender") == username
                     and msg.get("receiver") == peer)
                    or
                    (msg.get("sender") == peer
                     and msg.get("receiver") == username)
                )
            ]
        return json.dumps({"messages": result}).encode("utf-8")
    except Exception as e:
        import traceback
        traceback.print_exc()
        return json.dumps({
            "error": str(e)
        }).encode("utf-8")
def create_sampleapp(ip, port):
    # Prepare and launch the RESTful application
    app.prepare_address(ip, port)
    app.run()

