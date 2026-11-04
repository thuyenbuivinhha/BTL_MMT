# Chức năng của từng file và từng hàm
```client/main.py``` - Chạy ứng dụng: khởi tạo Tkinter, tạo ```ChatclientAPI```, tạo các frame, kết nối các callback -> gọi ```root.mainloop()``` để chạy giao diện
1. Client - Phía users
```client/gui/login_frame.py``` - Màn hình đăng nhập
```client/gui/chat_frame.py``` — Khung chat
```client/gui/sidebar.py``` - Danh sách người dùng
```client/gui/file_frame.py``` - Giao diện gửi file
```client/client_api.py``` - Cầu nối GUI và backend
2. Application - Xử lý nội dung
3. Protocol
4. Server
5. Tests
6. Transport