import threading
import time

states = ["slow start", "congestion avoidance", "fast recovery"]

class CongestionControl:
    def __init__(self):
        self.mss = 1400
        self.cwnd = float(self.mss)
        self.ssthresh = float(64 * 1024) # 64KB
        self.dupACKcount = 0
        self.state = states[0]
        self.lock = threading.Lock()
        self.start_time = time.time()

    def halveSsthreash(self):
        self.ssthresh = max(self.cwnd / 2.0, 2.0 * self.mss)

    def window(self, rwnd=None):
        with self.lock:
            w = int(self.cwnd)
        if rwnd is not None:
            w = min(w, int(rwnd))
        return max(w, self.mss)

    def on_new_ack(self):
        with self.lock:
            if self.state == states[0]:
                self.cwnd += self.mss
                self.dupACKcount = 0
                if self.cwnd >= self.ssthresh:
                    self.state = states[1]
                return 
 
            elif self.state == states[1]:
                self.cwnd += self.mss * (self.mss / self.cwnd)
                self.dupACKcount = 0
                return
 
            elif self.state == states[2]:
                self.cwnd = self.ssthresh                  
                self.dupACKcount = 0
                self.state = states[1]
                return

    def on_duplicate_ack(self):
        with self.lock:
            retransmit = False
            if self.state == states[0]:
                self.dupACKcount += 1
            else:
                self.dupACKcount += 1
                if self.dupACKcount == 3:
                    self.halveSsthreash()                  
                    self.cwnd = self.ssthresh + 3 * self.mss 
                    self.state = states[2]
                    retransmit = True
            return retransmit

    def on_timeout(self):
        with self.lock:
            self.halveSsthreash()                       
            self.cwnd = float(self.mss)                  
            self.dupACKcount = 0
            self.state = states[0]
            return True

clients = {}
clientLock = threading.Lock()

def get_congestion_control(client_key):
    with clientLock:
        if client_key not in clients:
            clients[client_key] = CongestionControl()
        return clients[client_key]
 
 
def remove_congestion_control(client_key):
    with clientLock:
        return clients.pop(client_key, None)