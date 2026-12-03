const $ = (selector) => document.querySelector(selector);
let currentUser = null;
let toastTimer;

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

async function api(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
}

function setAuthTab(tab) {
  document.querySelectorAll(".auth-tab").forEach(button => {
    button.classList.toggle("active", button.dataset.tab === tab);
  });
  $("#loginForm").classList.toggle("hidden", tab !== "login");
  $("#registerForm").classList.toggle("hidden", tab !== "register");
  $("#authMessage").textContent = "";
}

document.querySelectorAll(".auth-tab").forEach(button => {
  button.addEventListener("click", () => setAuthTab(button.dataset.tab));
});

function showApp(user) {
  currentUser = user;
  $("#authSection").classList.add("hidden");
  $("#appSection").classList.remove("hidden");
  $("#logoutBtn").classList.remove("hidden");
  $("#welcomeText").textContent = `Welcome, ${user.name}`;
  $("#myName").textContent = user.name;
  $("#myUsername").textContent = `@${user.username}`;
  $("#myAvatar").textContent = user.name.charAt(0);
  $("#composerAvatar").textContent = user.name.charAt(0);
  loadFeed();
  loadSuggestions();
  loadReels();
}

function showAuth() {
  currentUser = null;
  $("#appSection").classList.add("hidden");
  $("#authSection").classList.remove("hidden");
  $("#logoutBtn").classList.add("hidden");
  $("#welcomeText").textContent = "A place to connect";
}

$("#loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  try {
    const result = await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(Object.fromEntries(form))
    });
    event.target.reset();
    showApp(result.user);
    showToast("Welcome back!");
  } catch (error) {
    $("#authMessage").textContent = error.message;
  }
});

$("#registerForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  try {
    const result = await api("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(Object.fromEntries(form))
    });
    event.target.reset();
    showApp(result.user);
    showToast("Your account is ready!");
  } catch (error) {
    $("#authMessage").textContent = error.message;
  }
});

$("#logoutBtn").addEventListener("click", async () => {
  try {
    await api("/api/auth/logout", { method: "POST", body: "{}" });
    showAuth();
    showToast("You have logged out.");
  } catch (error) {
    showToast(error.message);
  }
});

$("#postForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const textarea = event.currentTarget.elements.content;
  try {
    await api("/api/posts", {
      method: "POST",
      body: JSON.stringify({ content: textarea.value })
    });
    textarea.value = "";
    await loadFeed();
    showToast("Your post is live!");
  } catch (error) {
    showToast(error.message);
  }
});

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}

function timeAgo(dateValue) {
  const date = new Date(dateValue);
  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

async function loadFeed() {
  const container = $("#postsContainer");
  try {
    const { posts } = await api("/api/posts");
    if (!posts.length) {
      container.innerHTML = '<div class="empty-state">No posts yet. Be the first to share something!</div>';
      return;
    }
    container.innerHTML = posts.map(post => `
      <article class="post-card" data-post-id="${post.id}">
        <div class="post-header">
          <div class="avatar">${escapeHTML(post.name.charAt(0))}</div>
          <div class="post-author"><strong>${escapeHTML(post.name)}</strong><span>@${escapeHTML(post.username)}</span></div>
          <span class="post-time">${timeAgo(post.created_at)}</span>
        </div>
        <p class="post-content">${escapeHTML(post.content)}</p>
        <div class="post-actions">
          <button class="action-btn ${post.liked_by_me ? "liked" : ""}" data-action="like">♥ ${post.like_count} Likes</button>
          <button class="action-btn" data-action="comments">◷ ${post.comment_count} Comments</button>
          ${currentUser && Number(post.user_id) === Number(currentUser.id) ? '<button class="action-btn" data-action="delete">Delete post</button>' : ""}
        </div>
        <div class="comment-area hidden">
          <div class="comment-list"></div>
          <form class="comment-form"><input name="content" placeholder="Write a comment…" maxlength="500" required><button type="submit">Send</button></form>
        </div>
      </article>
    `).join("");
  } catch (error) {
    container.innerHTML = `<div class="empty-state">${escapeHTML(error.message)}</div>`;
  }
}

$("#postsContainer").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const card = button.closest(".post-card");
  const postId = card.dataset.postId;
  try {
    if (button.dataset.action === "like") {
      await api(`/api/posts/${postId}/like`, { method: "POST", body: "{}" });
      await loadFeed();
    } else if (button.dataset.action === "comments") {
      const area = card.querySelector(".comment-area");
      area.classList.toggle("hidden");
      if (!area.classList.contains("hidden")) await loadComments(postId, area);
    } else if (button.dataset.action === "delete") {
      if (!confirm("Delete this post?")) return;
      await api(`/api/posts/${postId}`, { method: "DELETE" });
      await loadFeed();
      showToast("Post deleted.");
    }
  } catch (error) {
    showToast(error.message);
  }
});

async function loadComments(postId, area) {
  try {
    const { comments } = await api(`/api/posts/${postId}/comments`);
    area.querySelector(".comment-list").innerHTML = comments.length
      ? comments.map(comment => `<div class="comment"><strong>${escapeHTML(comment.name)}</strong>${escapeHTML(comment.content)}</div>`).join("")
      : '<p class="muted">No comments yet. Start the conversation.</p>';
  } catch (error) {
    showToast(error.message);
  }
}

$("#postsContainer").addEventListener("submit", async (event) => {
  if (!event.target.matches(".comment-form")) return;
  event.preventDefault();
  const card = event.target.closest(".post-card");
  const postId = card.dataset.postId;
  const input = event.target.elements.content;
  try {
    await api(`/api/posts/${postId}/comments`, {
      method: "POST",
      body: JSON.stringify({ content: input.value })
    });
    input.value = "";
    await loadComments(postId, card.querySelector(".comment-area"));
    await loadFeed();
    showToast("Comment added.");
  } catch (error) {
    showToast(error.message);
  }
});

async function loadSuggestions() {
  const container = $("#suggestions");
  try {
    const { users } = await api("/api/users/suggestions");
    container.innerHTML = users.length ? users.map(user => `
      <div class="person" data-user-id="${user.id}">
        <div class="avatar">${escapeHTML(user.name.charAt(0))}</div>
        <div class="person-info"><strong>${escapeHTML(user.name)}</strong><span>@${escapeHTML(user.username)}</span></div>
        <button class="follow-btn ${user.following ? "following" : ""}" data-follow>${user.following ? "Following" : "Follow"}</button>
      </div>
    `).join("") : '<p class="muted">You are all caught up. Invite your friends!</p>';
  } catch (error) {
    container.innerHTML = `<p class="muted">${escapeHTML(error.message)}</p>`;
  }
}

$("#suggestions").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-follow]");
  if (!button) return;
  const person = button.closest(".person");
  try {
    await api(`/api/users/${person.dataset.userId}/follow`, { method: "POST", body: "{}" });
    await loadSuggestions();
  } catch (error) {
    showToast(error.message);
  }
});

async function init() {
  try {
    const result = await api("/api/auth/me");
    if (result.user) showApp(result.user);
    else showAuth();
  } catch {
    showAuth();
  }
}

async function loadReels() {
  const container = $("#reelsContainer");

  try {
    const reels = await api("/api/reels");

    if (!reels.length) {
      container.innerHTML =
        '<div class="empty-state">No reels yet. Upload your first reel!</div>';
      return;
    }

    container.innerHTML = reels.map(reel => `
      <article class="reel-card">
        <div class="reel-author">
          <strong>@${escapeHTML(reel.username)}</strong>
          <span>${timeAgo(reel.created_at)}</span>
        </div>

        <video controls playsinline preload="metadata">
          <source src="${escapeHTML(reel.video_url)}">
          Your browser does not support video.
        </video>

        <p>${escapeHTML(reel.caption || "")}</p>
      </article>
    `).join("");

  } catch (error) {
    container.innerHTML =
      `<div class="empty-state">${escapeHTML(error.message)}</div>`;
  }
}

$("#reelForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const form = event.currentTarget;
  const video = form.elements.video.files[0];
  const message = $("#reelMessage");

  if (!video) {
    message.textContent = "Please select a video.";
    return;
  }

  if (video.size > 50 * 1024 * 1024) {
    message.textContent = "Video must be smaller than 50 MB.";
    return;
  }

  const formData = new FormData(form);

  try {
    message.textContent = "Uploading reel...";

    const response = await fetch("/api/reels", {
      method: "POST",
      credentials: "same-origin",
      body: formData
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Upload failed.");
    }

    form.reset();
    message.textContent = result.message;

    await loadReels();
    showToast("Reel uploaded successfully!");

  } catch (error) {
    message.textContent = error.message;
  }
});
init();
