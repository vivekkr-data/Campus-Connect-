const { app, main } = require("./app"),
  request = require("supertest"),
  assert = require("node:assert/strict");
const User = require("./models/user"),
  Post = require("./models/post"),
  db = require("mongoose");
async function run() {
  const local =
    await require("mongodb-memory-server-core").MongoMemoryServer.create();
  try {
    const codes = {};
    app.locals.testMail = (email, code) => {
      codes[email] = code;
    };
    const verify = (agent) => post(agent, "/verify").type("form");
    await main(local.getUri());
    const owner = request.agent(app),
      student = request.agent(app);
    const post = (agent, path) =>
      agent.post(path).set("Sec-Fetch-Site", "same-origin");
    await request(app).get("/health").expect(200, { ready: true });
    await request(app)
      .post("/signup")
      .set("Origin", "https://other.example")
      .expect(403);

    // Verify the forms and the signed-out experience.
    await owner
      .get("/signup")
      .expect(200)
      .expect(/Full name/);
    await owner
      .get("/login")
      .expect(200)
      .expect(/Welcome back/);
    await owner.get("/posts/new").expect(302).expect("Location", "/login");
    await post(owner, "/signup")
      .type("form")
      .send({ name: "Test", email: "invalid-address", password: "abcdefgh" })
      .expect(400);
    for (const agent of [owner, student]) {
      const email = agent === owner ? "owner@nits.ac.in" : "guest@example.org";
      await post(agent, "/signup")
        .type("form")
        .send({ name: "Student", email, password: "abcdefgh" })
        .expect(302);
      await agent.get("/posts/new").expect(302);
      await verify(agent).send({ code: "000000" }).expect(400);
      assert.equal(await User.exists({ email }), null);
      await verify(agent).send({ code: codes[email] }).expect(302);
      await agent.get("/posts/new").expect(200);
    }

    const loginData = { email: "owner@nits.ac.in", password: "abcdefgh" };
    await post(owner, "/logout").expect(302);
    await owner.get("/posts/new").expect(302).expect("Location", "/login");
    await post(owner, "/signup")
      .type("form")
      .send({ ...loginData, name: "Duplicate" })
      .expect(400);
    await post(owner, "/login")
      .type("form")
      .send({ ...loginData, password: "incorrect" })
      .expect(302)
      .expect("Location", "/login");
    await owner.get("/login").expect(/Incorrect email/);
    await owner
      .post("/login")
      .set("Origin", "http://localhost")
      .set("Host", "localhost")
      .type("form")
      .send(loginData)
      .expect(302);
    await owner.get("/posts/new").expect(200);
    console.log("Signup, login, logout and invalid credentials passed");
    await post(owner, "/posts")
      .type("form")
      .send({
        title: "Bike",
        details: "Test",
        tag: "Gate",
        price: "2500",
        kind: "Market",
        product: "Bicycles",
      })
      .expect(302);
    const path = "/posts/" + (await Post.findOne()).id;
    await owner.get(path).expect(200);
    await owner.get(path + "/edit").expect(200);
    const bike = {
      title: "Bike",
      kind: "Market",
      product: "Bicycles",
      price: "2400",
      details: "Updated",
      tag: "Gate",
    };
    await post(owner, "/posts")
      .type("form")
      .send({ ...bike, price: -1 })
      .expect(400);
    await post(student, path + "?_method=PUT")
      .type("form")
      .send(bike)
      .expect(403);
    await post(owner, path + "?_method=PUT")
      .field(bike)
      .expect(302);
    assert.equal((await Post.findOne()).price, 2400);
    await owner.get("/api/posts?q=Bike").expect(200).expect(/Bike/);
    await student.get(path + "/edit").expect(403);
    await post(student, path + "?_method=DELETE").expect(403);
    await post(student, path + "/saved").expect(302);
    await student.get("/posts?tab=Saved").expect(/Bike/);
    await post(student, path + "/reports").expect(302);
    await student.get("/posts?tab=Reports").expect(403);
    const admin = request.agent(app);
    await post(admin, "/signup")
      .type("form")
      .send({
        name: "Moderator",
        email: "moderator@nits.ac.in",
        password: "abcdefgh",
      })
      .expect(302);
    await verify(admin)
      .send({ code: codes["moderator@nits.ac.in"] })
      .expect(302);
    await User.updateOne({ email: "moderator@nits.ac.in" }, { admin: true });
    await admin.get("/posts?tab=Reports").expect(/Bike/);
    await post(student, path + "/dismiss").expect(403);
    await post(admin, path + "/dismiss").expect(302);
    await admin
      .get("/posts?tab=Reports")
      .expect(200)
      .expect(/No posts/);
    await post(owner, path + "/close").expect(302);
    assert.equal((await Post.findOne()).closed, true);
    await post(owner, "/posts")
      .field({
        title: "Notes",
        kind: "Resources",
        material: "Notes",
        semester: "2",
        branch: "CSE",
        tag: "CS",
        details: "Test",
      })
      .attach("file", Buffer.from("%PDF-1.4"), "notes.pdf")
      .expect(302);
    const pdf = "/posts/" + (await Post.findOne({ kind: "Resources" })).id;
    await post(student, pdf + "/ratings")
      .type("form")
      .send({ score: 6 })
      .expect(400);
    await post(student, pdf + "/ratings")
      .type("form")
      .send({ score: 5 })
      .expect(302);
    await student.get(pdf).expect(/5.0 \/ 5/);
    await student
      .get(pdf + "/file")
      .expect("Content-Type", /pdf/)
      .expect(200);
    await post(owner, "/posts")
      .type("form")
      .send({
        title: "Meet",
        kind: "Events",
        deadline: "2099-01-01",
        club: "Science",
        date: "2099-10-10",
        tag: "SAC",
        details: "Talk",
      })
      .expect(302);
    const event = "/posts/" + (await Post.findOne({ kind: "Events" })).id;
    await post(student, event + "/members").expect(302);
    await owner.get(event).expect(/guest@example.org/);
    // Claims can be withdrawn. A closed post accepts no new claims.
    await post(owner, "/posts")
      .type("form")
      .send({
        kind: "Lost",
        title: "Notebook",
        details: "Green cover",
        tag: "Library",
        date: "2026-01-01",
      })
      .expect(302);
    const lost = "/posts/" + (await Post.findOne({ kind: "Lost" })).id;
    await post(student, lost + "/members").expect(302);
    await owner.get(lost).expect(/guest@example.org/);
    await post(student, lost + "/members").expect(302);
    await post(owner, lost + "/close").expect(302);
    await post(student, lost + "/members").expect(400);

    // The public API returns 12 items per page and excludes contact and file data.
    const bikePost = await Post.findById(path.split("/").pop());
    await Post.insertMany(
      Array.from({ length: 12 }, (_, i) => ({
        ...bike,
        title: "Bike " + i,
        owner: bikePost.owner,
        author: "Student",
      })),
    );
    const first = await request(app).get("/api/posts?tab=Market").expect(200);
    assert.equal(first.body.length, 12);
    assert.equal(first.body[0].owner, undefined);
    assert.equal(first.body[0].data, undefined);
    const second = await request(app)
      .get("/api/posts?tab=Market&page=2")
      .expect(200);
    assert.equal(second.body.length, 1);
    await request(app).get("/posts?page=0").expect(400);
    await post(admin, path + "?_method=DELETE").expect(302);
    await owner.get(path).expect(404);
    await owner
      .get("/posts?tab=Resources&branch=CSE&semester=2")
      .expect(200)
      .expect(/Notes/);
    await owner
      .get("/posts?tab=Lost&location=Library&date=2026-01-01")
      .expect(200)
      .expect(/Notebook/);
    await owner.get("/posts?tab=Events&upcoming=on").expect(200).expect(/Meet/);
    await post(owner, "/profile")
      .type("form")
      .send({ name: "Aditi", branch: "CSE", bio: "Student", year: "2" })
      .expect(302);
    await owner.get("/profile").expect(/Aditi/);
    await post(owner, "/posts")
      .type("form")
      .send({
        kind: "Clubs",
        club: "Coding Club",
        title: "Workshop",
        tag: "Lab",
        details: "Web meetup",
      })
      .expect(302);
    await student.get("/posts?tab=Clubs&club=Coding").expect(/Workshop/);
    await owner.get("/admin").expect(403);
    await admin.get("/admin").expect(200);
    await owner.get("/profile").expect(200);
    await owner.get("/alerts").expect(200);
    const target = await User.findOne({ email: "guest@example.org" });
    await post(owner, "/messages/" + target.id)
      .type("form")
      .send({ text: "hello" })
      .expect(201);
    await admin.get("/messages/" + target.id + "/history").expect(200, []);
    await owner
      .get("/messages/" + target.id + "/history")
      .expect(200, [{ mine: true, text: "hello" }]);
    await Post.updateOne({ kind: "Events" }, { deadline: "2001-01-01" });
    await post(admin, event + "/members").expect(400);
    const reset = request.agent(app);
    await post(reset, "/forgot")
      .type("form")
      .send({ email: target.email })
      .expect(302);
    await post(reset, "/reset")
      .type("form")
      .send({ code: codes[target.email], password: "newpass123" })
      .expect(302);
    await student.get("/profile").expect(302);
    await post(student, "/login")
      .type("form")
      .send({ email: target.email, password: "newpass123" })
      .expect(302);
    await student.get("/profile").expect(200);
    const server = app.listen(0, "127.0.0.1");
    await require("node:events").once(server,"listening");
    const io = require("./extrainfo/live");
    io(app, server);
    const origin = "http://127.0.0.1:" + server.address().port;
    const auth = await post(request(app), "/login")
      .type("form")
      .send({ email: target.email, password: "newpass123" })
      .expect(302);
    const client = require("socket.io-client").io(origin, {
      transports: ["websocket"],
      extraHeaders: {
        Origin: origin,
        Cookie: auth.headers["set-cookie"][0].split(";")[0],
      },
      reconnection: false,
    });
    try {
      const { once } = require("node:events");
      const signal = AbortSignal.timeout(6000);
      await once(client, "connect", { signal });
      const update = once(client, "activity", { signal });
      await post(owner, "/messages/" + target.id)
        .type("form")
        .send({ text: "Realtime" })
        .expect(201);
      await update;
    } finally {
      client.disconnect();
      await app.locals.io.close();
    }
    console.log("Integration and Socket.IO checks passed");
  } finally {
    await db.disconnect();
    await local.stop();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
