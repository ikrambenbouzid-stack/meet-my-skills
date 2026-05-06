const express = require('express');
const app = express();

app.get('/profiles/all', (req, res) => {
    res.json({ message: "It works!" });
});

app.listen(3001, () => {
    console.log("Test server running on port 3000");
});