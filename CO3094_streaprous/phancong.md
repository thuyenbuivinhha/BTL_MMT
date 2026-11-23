## Tuần 1 - Tìm hiểu đề bài và hiện thực từng module (7/11 - 13/11)
1. Đọc slide và xem thử frame work
2. **Gặp nhau offline để ngồi mò trình chat cơ bản (chưa tích hợp 3 module) - Kiểu chat cơ bản, những câu ngắn để biết cách hoạt động của app**
3. Kiểm tra TCP handshark và HTTP GET / POST baseline
4. Hiện thực 3 module: reliability, flow control và congestion control
5. Mỗi module viết 1 phần giải thích cụ thể về module của mình để tiện chốt báo cáo cuối
## Tuần 2 - Kết hợp lại toàn repo và thực hiện test app (14/11 - ngày học lab4)
1. Tích hợp cả 3 module vào cùng một luồng
2. Kết nối TCP với HTTP server và kiểm tra request / respone
3. Test mất packet / ACK, receiver buffer đầy và tình huống congestion mô phỏng
4. Chuẩn bị mọi thứ cho lab4

|Thành viên | Nhiệm vụ |File|
|-----------|----------|----|
Thuyên| Kết hợp 3 module, demo|```streaprous_raw_connection.py```
|Anh & Minh| Reliability|```tcp_reliability.py```
|Thuyên & Vy| Flow Control | ```tcp_flow_control.py```
|Tâm & Nhân| Congestion Control | ```tcp_congestion_control.py```
|Team - Offline|HTTP GET / POST, kết nối html| ```httpadapter.py, request.py, response.py```
|Teaam - Offline| Kiểm thử TCP / HTTP, kiểm trâ lỗi,...| ```test_tcp.py```

----
## Tên hàm đề xuất cho 3 file ứng với 3 module (nếu thấy k hợp lý thì nhắn vào nhóm liền nha)

### 1. `tcp_reliability.py` — Minh & Anh

**Mục tiêu:** Đảm bảo dữ liệu được nhận đầy đủ, đúng thứ tự và không bị trùng.

| Hàm | Chức năng |
|---|---|
| `__init__()` | Khởi tạo sequence number, timeout và danh sách packet chưa được ACK |
| `on_send()` | Gán sequence number và lưu dữ liệu đã gửi |
| `on_ack()` | Xử lý ACK, xác định dữ liệu đã được nhận |
| `on_receive()` | Kiểm tra packet đúng thứ tự, trùng hoặc sai thứ tự |
| `check_timeouts()` | Tìm những packet đã gửi nhưng quá thời gian chờ ACK |
| `mark_retransmitted()` | Cập nhật trạng thái sau khi gửi lại packet |
| `bytes_in_flight()` | Tính số byte đã gửi nhưng chưa được ACK |

---

## 2. `tcp_flow_control.py` — Thuyên & Vy

**Mục tiêu:** Ngăn sender gửi dữ liệu vượt quá khả năng tiếp nhận của receiver.

| Hàm | Chức năng |
|---|---|
| `__init__()` | Khởi tạo dung lượng receive buffer và window |
| `update_peer_rwnd()` | Cập nhật rwnd do receiver thông báo |
| `get_peer_rwnd()` | Trả về giới hạn gửi hiện tại |
| `recv_available()` | Tính dung lượng trống của receive buffer |
| `advertised_rwnd()` | Tính window mà receiver sẽ thông báo |
| `buffer_received()` | Lưu dữ liệu vừa nhận vào buffer |
| `read_received()` | Đọc dữ liệu khỏi buffer, giải phóng dung lượng |

---

## 3. `tcp_congestion_control.py` — Tâm & Nhân

**Mục tiêu:** Điều chỉnh lượng dữ liệu truyền trên mạng nhằm hạn chế congestion.

| Hàm | Chức năng |
|---|---|
| `__init__()` | Khởi tạo cwnd, ssthresh, MSS |
| `get_cwnd()` | Trả về congestion window hiện tại |
| `on_ack()` | Tăng cwnd theo Slow Start hoặc Congestion Avoidance |
| `on_loss()` | Điều chỉnh cwnd và ssthresh khi mất gói |

> Công thức tăng/giảm cwnd cụ thể sẽ bám theo slide của thầy.