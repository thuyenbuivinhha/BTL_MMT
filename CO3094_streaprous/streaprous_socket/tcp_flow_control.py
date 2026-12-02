import threading

class TCPFlowControl:
    def __init__(self, rcv_buffer_size=16384):
        self.rcv_buffer_size = rcv_buffer_size
        self.buffer = bytearray()
        self.last_byte_rcvd = 0
        self.last_byte_read = 0
        self.peer_rwnd = rcv_buffer_size

    def recv_available(self) -> int:
        buffered_data = self.last_byte_rcvd - self.last_byte_read
        free_space = self.rcv_buffer_size - buffered_data
        return max(0, free_space)

    def buffer_received(self, data: bytes) -> bool:
        data_len = len(data)
        if data_len <= self.recv_available():
            self.buffer.extend(data)
            self.last_byte_rcvd += data_len
            return True
        return False

    def read_received(self, bytes_to_read: int) -> bytes:
        actual_bytes = min(bytes_to_read, len(self.buffer))
        read_data = bytes(self.buffer[:actual_bytes])
        del self.buffer[:actual_bytes]
        self.last_byte_read += actual_bytes
        return read_data

    def can_send(self, bytes_in_flight: int, next_packet_size: int) -> bool:
        return (bytes_in_flight + next_packet_size) <= self.peer_rwnd

    def get_buffered_data_size(self) -> int:
        return self.last_byte_rcvd - self.last_byte_read

clients = {}
clientLock = threading.Lock()

def get_flow_control(client_key):
    with clientLock:
        if client_key not in clients:
            clients[client_key] = TCPFlowControl()
        return clients[client_key]
 
 
def remove_flow_control(client_key):
    with clientLock:
        return clients.pop(client_key, None)