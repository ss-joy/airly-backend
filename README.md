POST http://localhost:3000/api/sign-up
Content-Type: application/json

{
  "email": "tester3",
  "password": "123456",
  "retypePassword": "123456"
}

###

POST http://localhost:3000/api/login
Content-Type: application/json

{
  "email": "tester3",
  "password": "123456"
}

###

GET http://localhost:3000/api/secret-route
Authorization: Bearer <your-token>
# Main Branch
**dev**


# Contributors
- Tariqul Islam Rony
  - Github: https://github.com/TIRony 

- Sakil Sazzad Joy
  - Github: https://github.com/ss-joy