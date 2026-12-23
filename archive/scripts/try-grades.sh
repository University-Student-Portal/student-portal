#!/usr/bin/env bash
login() {
  curl -s -X POST http://localhost:4001/auth/login \
    -H 'Content-Type: application/json' \
    -d "{\"email\":\"$1\",\"password\":\"$2\"}" \
    | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).token))'
}

REG=$(login registrar@portal.test registrar123)
STU=$(login student@portal.test student123)

echo "--- registrar publishes a grade"
curl -s -X PUT http://localhost:4003/grades \
  -H "Authorization: Bearer $REG" -H 'Content-Type: application/json' \
  -d '{"studentId":"s1","courseId":"c1","score":93}'

echo
echo "--- student reads own grades"
curl -s http://localhost:4003/grades/me -H "Authorization: Bearer $STU"
echo
