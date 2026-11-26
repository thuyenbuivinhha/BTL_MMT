import time
from tcp_congestion_control import CongestionControl, get_congestion_control, remove_congestion_control
import threading

class TCPReliability:
    def __init__(self, congestion_control: CongestionControl):
        self.send_base = 0
        self.next_seq = 0
        self.expected_seq = 0
        self.recv_error = {}
        self.unacked = {}
        self.timer_start = None
        self.max_timeout = 8.0 
        self.estimated_rtt = None
        self.dev_rtt = 0.0
        self.timeout = 1.0 
        self.congestionControl = congestion_control
        self.window_size = congestion_control.window()      

    def on_send(self, data):
        if len(data) == 0:
            raise ValueError("data rỗng: không thể được ACK")
        if self.bytes_in_flight() + len(data) > self.window_size:
            return None
        seqnum = self.next_seq
        now = time.time()
        self.unacked[seqnum] = {
            "data": data,
            "send_time": now,
            "retransmitted": False,
        }
        self.next_seq += len(data)
        if self.timer_start is None:     
            self.timer_start = now
        return seqnum

    def bytes_in_flight(self):
        last_acked = self.send_base
        last_sent = self.next_seq
        return last_sent - last_acked

    def get_waiting_data(self, ordered_data):
        for seqnum in sorted(self.recv_error):
            if seqnum > self.expected_seq:
                break
            data = self.recv_error.pop(seqnum)
            if seqnum +len(data) <= self.expected_seq:
                continue
            data = data[self.expected_seq - seqnum:]
            ordered_data.append(data)
            self.expected_seq += len(data)

    def on_receive(self, seqnum, data):
        if seqnum + len(data) <= self.expected_seq:
            return "duplicate", b""
        if seqnum > self.expected_seq:
            if seqnum in self.recv_error and len(self.recv_error[seqnum]) >= len(data):
                return "duplicate", b""
            self.recv_error[seqnum] = data
            return "out_of_order", b""
        data = data[self.expected_seq - seqnum:]
        self.expected_seq += len(data)
        ordered_data = [data]
        self.get_waiting_data(ordered_data)
        return "in_order", b"".join(ordered_data)

    def _update_timeout(self, ack_response_time):
            if self.estimated_rtt is None:
                self.estimated_rtt = ack_response_time
                self.dev_rtt = ack_response_time / 2
            else:
                self.estimated_rtt = 0.875 * self.estimated_rtt + 0.125 * ack_response_time
                self.dev_rtt = 0.75 * self.dev_rtt + 0.25 * abs(ack_response_time - self.estimated_rtt)
            self.timeout = min(self.estimated_rtt + 4 * self.dev_rtt, self.max_timeout)

    def remove_ack_packets(self, acknum):
        sample_rtt = None
        is_oldest = True
        for seqnum in sorted(self.unacked):
            packet = self.unacked[seqnum]
            if seqnum + len(packet["data"]) <= acknum:
                if is_oldest and not packet["retransmitted"]:
                    sample_rtt = time.time() - packet["send_time"]
                is_oldest = False
                del self.unacked[seqnum]
        return sample_rtt

    def on_ack(self, acknum):
        if acknum > self.next_seq:
            return "invalid_ack", None

        if acknum > self.send_base:
            self.send_base = acknum
            self.congestionControl.on_new_ack()
            self.window_size = self.congestionControl.window()

            sample_rtt = self.remove_ack_packets(acknum)
            if sample_rtt:
                self._update_timeout(sample_rtt)
            elif self.estimated_rtt is not None:
                self.timeout = min(self.estimated_rtt + 4*self.dev_rtt, self.max_timeout)
            
            if len(self.unacked) > 0:
                self.timer_start = time.time()
            else:
                self.timer_start = None
            return "valid_ack", None

        if acknum == self.send_base and len(self.unacked) > 0:
            flag = self.congestionControl.on_duplicate_ack()
            self.window_size = self.congestionControl.window()
            if flag:
                seq, data = self.mark_retransmitted(min(self.unacked))
                return "fast_retransmit", (seq, data)
            return "duplicate_ack",None

        return "invalid_ack", None

    def check_timeouts(self):
        if self.timer_start is None or not self.unacked:
            return None
        
        now = time.time()
        if now - self.timer_start < self.timeout:
            return None
        
        self.congestionControl.on_timeout()
        self.window_size = self.congestionControl.window()
        self.timer_start = now

        seq, data = self.mark_retransmitted(min(self.unacked))

        return (seq, data)

    def mark_retransmitted(self, seqnum=None):
        if seqnum is None:
            if not self.unacked:
                return None
            seqnum = min(self.unacked)
        packet = self.unacked.get(seqnum)
        if packet is None:
            return None
        now = time.time()
        packet["retransmitted"] = True
        packet["send_time"] = now
        self.timer_start = now       
        return seqnum, packet["data"]

clients = {}
clientLock = threading.Lock()

def get_reliability(client_key):
    with clientLock:
        if client_key not in clients:
            clients[client_key] = TCPReliability(get_congestion_control(client_key))
        return clients[client_key]

def remove_reliability(client_key):
    with clientLock:
        remove_congestion_control(client_key)
        return clients.pop(client_key, None)