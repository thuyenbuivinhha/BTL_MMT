## Việc cần làm
Vẽ 1 cái hình mô phỏng việc trao đổi dữ liệu client A -> server -> client B
## Chốt các luồng xử lý chính
### 1. Đăng nhập
### 2. Tin nhắn chat
### 3. Truyền File
## Interface giữa GUI và Client Backend

# Kiến trúc và luồng dữ liệu

## Vai trò các thư mục

| Thư mục | Vai trò | Ví dụ |
| --- | --- | --- |
| `client/` | Giao diện và logic client | Người dùng đăng nhập, nhập tin nhắn |
| `server/` | Quản lý và kết nối các client | Tìm B, chuyển tin nhắn |
| `application/` | Xử lý nội dung chat/file | Tạo message, chia và ghép file |
| `protocol/` | Đảm bảo truyền dữ liệu đúng và kiểm soát tốc độ | ACK, retransmission, `rwnd`, `cwnd` |
| `transport/` | Gửi và nhận UDP packet thực tế | `sendto()`, `recvfrom()` |
| `tests/` | Kiểm thử các chức năng và cơ chế | Giả lập packet loss, buffer đầy |

## Đường đi chính của dữ liệu

1. **Tkinter GUI - A**  
   A nhập `Hello` và nhấn **Gửi**.

2. **Client Application**  
   Tạo message gửi đến B.  
   Module: `client_api.py` + `chat.py`.

3. **Reliable UDP Protocol**  
   Đóng gói, đánh seq, kiểm tra cửa sổ gửi.  
   Module: `packet.py` + ba module điều khiển.

4. **UDP Transport**  
   Gọi `socket.sendto()`.  
   Dữ liệu đi qua mạng đến Server.

5. **Server**  
   Nhận, xử lý, tìm Bob và chuyển tiếp tin nhắn.  
   Module: `server.py` + `router.py`.

6. **UDP Transport**  
   Server gửi packet đến Bob.

7. **Tkinter GUI — Bob**  
   Hiển thị tin nhắn `Hello` từ Alice.

## Team họp để quyết định kiến trúc 
(đề xuất là file nào làm gì và nối với nhau thế nào)