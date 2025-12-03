const API_BASE = "http://localhost:8080/api";

const DEFAULT_AVATAR = "https://cdn-icons-png.flaticon.com/512/149/149071.png"; 
const DEFAULT_POST_IMAGE = "https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&w=800&q=80";

const token = localStorage.getItem('token');
const currentUserRole = localStorage.getItem('role');
const myUserId = parseInt(localStorage.getItem('userId'));

if (!token) {
    window.location.href = 'login.html';
}

if (currentUserRole === 'ADMIN' || currentUserRole === 'OWNER') {
    document.getElementById('admin-link').style.display = 'block';
}

const savedAvatar = localStorage.getItem('avatar');
document.getElementById('nav-avatar').src = (savedAvatar && savedAvatar !== "null") ? savedAvatar : DEFAULT_AVATAR;

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerText = message;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.animation = 'fadeOut 0.5s forwards';
        setTimeout(() => { if (container.contains(toast)) toast.remove(); }, 500);
    }, 3000);
}

function openConfirmModal(message, onConfirm) {
    const modal = document.getElementById('confirm-modal');
    if (!modal) {
        if(confirm(message)) onConfirm();
        return;
    }
    
    document.getElementById('confirm-message').innerText = message;
    modal.classList.add('open');
    
    document.getElementById('confirm-yes-btn').onclick = () => {
        modal.classList.remove('open');
        onConfirm();
    };
    document.getElementById('confirm-cancel-btn').onclick = () => {
        modal.classList.remove('open');
    };
}

function logout() {
    localStorage.clear();
    window.location.href = 'login.html';
}

let allActivities = [];

async function loadFeed() {
    try {
        const res = await fetch(`${API_BASE}/feed`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.status === 403) {
            // Token invalid or expired
            logout();
            return;
        }

        if (!res.ok) throw new Error("Failed to fetch feed");
        
        allActivities = await res.json();
        renderPosts();
    } catch (err) {
        console.error(err);
        showToast("Could not load feed", "error");
    }
}


function renderPosts() {
    const container = document.getElementById('posts-feed');
    container.innerHTML = '';

    const posts = allActivities.filter(a => a.actionType === 'POST');

    // 1. GET MY LIKES
    const myLikedPostIds = new Set();
    allActivities.forEach(a => {
        if (a.actionType === 'LIKE' && a.actor.id === myUserId && a.targetPost) {
            myLikedPostIds.add(a.targetPost.id);
        }
    });

    // 2. GET MY FOLLOWS (From LocalStorage)
    const storedFollows = localStorage.getItem('following');
    const myFollowingIds = new Set(storedFollows ? JSON.parse(storedFollows) : []);

    if (posts.length === 0) {
        container.innerHTML = '<h3 style="text-align:center; grid-column: span 3;">No posts yet. Be the first!</h3>';
        return;
    }

    posts.forEach(act => {
        const post = act.targetPost;
        const author = act.actor;
        
        const displayAvatar = author.profilePictureUrl || DEFAULT_AVATAR;
        const displayPostImage = post.imageUrl || DEFAULT_POST_IMAGE;

        // Truncate Text
        let content = post.content || "";
        let readMoreHtml = '';
        if (content.length > 100) {
            content = content.substring(0, 100) + "...";
            readMoreHtml = `<a href="post.html?id=${post.id}" style="color:var(--color-primary); font-weight:bold;">Read More</a>`;
        }

        // Admin Delete Button
        let adminDeleteBtn = '';
        if (currentUserRole === 'ADMIN' || currentUserRole === 'OWNER') {
            adminDeleteBtn = `<button class="btn danger sm" onclick="adminDeletePost(${post.id})" style="margin-left:auto;">🗑️ Delete</button>`;
        }

        // Action Buttons
        const blockBtn = author.id === myUserId ? '' : 
            `<button class="btn danger sm" onclick="blockUser(${author.id})" title="Block User">🚫</button>`;

        // FOLLOW BUTTON STATE 
        const isFollowing = myFollowingIds.has(author.id);
        const followBtn = (author.id === myUserId) ? '' : (isFollowing 
            ? `<button class="branch__button" disabled style="background:transparent; border:1px solid var(--color-primary); cursor:default;">Following</button>`
            : `<button class="branch__button" onclick="followUser(this, ${author.id})">+ Follow</button>`);

        // Like Button State
        const isLiked = myLikedPostIds.has(post.id);
        const likeBtn = isLiked 
            ? `<button class="btn sm" disabled style="background:var(--color-gray-900); cursor:default;">✔️ Liked</button>` 
            : `<button class="btn sm" onclick="likePost(this, ${post.id})">❤️ Like</button>`;

        const html = `
        <article class="post">
            <div class="post__head" style="padding: 1rem; display:flex; align-items:center; justify-content:space-between;">
                 <small style="opacity:0.7">Post #${post.id}</small>
                 ${adminDeleteBtn} 
            </div>

            <a href="post.html?id=${post.id}">
                <div class="post__thumbnail">
                    <img src="${displayPostImage}" alt="Post Image">
                </div>
            </a>
            
            <div class="post__info">
                <div class="post__author">
                    <div class="post__author-avatar">
                        <img src="${displayAvatar}" alt="Avatar">
                    </div>
                    <div class="post__author-details">
                        <h5>${author.username} ${followBtn}</h5>
                        <small>${new Date(act.timestamp).toLocaleString()}</small>
                    </div>
                    <div style="margin-left: auto;">
                        ${blockBtn}
                    </div>
                </div>
                
                <p>
                    ${content} ${readMoreHtml}
                </p>
                
                <div class="post__action-bar">
                    ${likeBtn}
                </div>
            </div>
        </article>
        `;
        container.insertAdjacentHTML('beforeend', html);
    });
}

function renderActivity() {
    const container = document.getElementById('activity-feed');
    container.innerHTML = '';
    
    if (allActivities.length === 0) {
        container.innerHTML = '<h3 style="text-align:center;">No activity yet.</h3>';
        return;
    }

    allActivities.forEach(act => {
        let icon = '📢';
        if (act.actionType === 'LIKE') icon = '❤️';
        if (act.actionType === 'FOLLOW') icon = '👣';

        const displayAvatar = act.actor.profilePictureUrl || DEFAULT_AVATAR;
        const msg = act.description.replace(act.actor.username, '');

        const html = `
        <div class="activity-row">
            <div class="avatar" style="width: 40px; height: 40px; min-width: 40px;">
                <img src="${displayAvatar}">
            </div>
            <div>
                <small style="color: var(--color-primary);">${new Date(act.timestamp).toLocaleTimeString()}</small>
                <p><strong>${icon} ${act.actor.username}</strong> ${msg}</p>
            </div>
        </div>
        `;
        container.insertAdjacentHTML('beforeend', html);
    });
}

function switchFeed(type) {
    if (type === 'posts') {
        document.getElementById('posts-feed').style.display = 'grid';
        document.getElementById('activity-feed').style.display = 'none';
        document.getElementById('tab-posts').classList.add('active');
        document.getElementById('tab-activity').classList.remove('active');
        renderPosts();
    } else {
        document.getElementById('posts-feed').style.display = 'none';
        document.getElementById('activity-feed').style.display = 'block';
        document.getElementById('tab-posts').classList.remove('active');
        document.getElementById('tab-activity').classList.add('active');
        renderActivity();
    }
}


async function createPost(e) {
    e.preventDefault();
    const content = document.getElementById('post-content').value;
    const file = document.getElementById('post-file').files[0];

    const formData = new FormData();
    formData.append('content', content);
    if (file) formData.append('file', file);

    try {
        showToast("Uploading...", "success");
        const res = await fetch(`${API_BASE}/post`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
            body: formData
        });

        if (res.ok) {
            showToast("Posted successfully!", "success");
            closePostModal();
            loadFeed(); 
        } else {
            const data = await res.json();
            showToast(data.message || "Error creating post", "error");
        }
    } catch (err) { showToast("Server Error", "error"); }
}

async function blockUser(userId) {
    openConfirmModal(
        "Block this user? You won't see their posts anymore.", 
        async () => {
            try {
                const res = await fetch(`${API_BASE}/block/${userId}`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if(res.ok) {
                    showToast("User Blocked", "success");
                    allActivities = allActivities.filter(a => a.actor.id !== userId);
                    renderPosts();
                }
            } catch(err) { showToast("Error blocking user", "error"); }
        }
    );
}

async function adminDeletePost(postId) {
    openConfirmModal(
        "ADMIN ACTION: Are you sure you want to delete this post?",
        async () => {
            try {
                const res = await fetch(`${API_BASE}/admin/delete-post/${postId}`, {
                    method: 'DELETE',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                
                if (res.ok) {
                    showToast("Post Deleted by Admin", "success");
                    loadFeed(); 
                } else {
                    const txt = await res.text();
                    showToast(txt || "Failed to delete", "error");
                }
            } catch (e) { showToast("Server Error", "error"); }
        }
    );
}

async function likePost(btnElement, postId) {
    btnElement.disabled = true;
    btnElement.innerHTML = "✔️ Liked";
    btnElement.style.background = "var(--color-gray-900)";
    
    try {
        const res = await fetch(`${API_BASE}/like/${postId}`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if(res.ok) showToast("Liked!", "success");
        else {
             btnElement.disabled = false;
             btnElement.innerHTML = "❤️ Like";
        }
    } catch(err) {}
}

async function followUser(btnElement, userId) {
    btnElement.disabled = true;
    btnElement.innerHTML = "Following";
    btnElement.style.background = "transparent";
    btnElement.style.border = "1px solid var(--color-primary)";
    
    const stored = localStorage.getItem('following');
    const list = stored ? JSON.parse(stored) : [];
    if (!list.includes(userId)) {
        list.push(userId);
        localStorage.setItem('following', JSON.stringify(list));
    }

    try {
        const res = await fetch(`${API_BASE}/follow/${userId}`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if(res.ok) showToast("Followed!", "success");
    } catch(err) {}
}

function openPostModal() { document.getElementById('post-modal').classList.add('open'); }
function closePostModal() { document.getElementById('post-modal').classList.remove('open'); }

document.getElementById('create-post-form').addEventListener('submit', createPost);


const searchInput = document.getElementById('search-input');
let searchTimeout = null;

if (searchInput) {
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        
        if (searchTimeout) clearTimeout(searchTimeout);

        if (query.length === 0) {
            loadFeed();
            return;
        }

        searchTimeout = setTimeout(() => performSearch(query), 300);
    });
}

async function performSearch(query) {
    try {
        const res = await fetch(`${API_BASE}/search?q=${query}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const users = await res.json();
        renderSearchResults(users);
    } catch (err) { console.error(err); }
}

function renderSearchResults(users) {
    const container = document.getElementById('posts-feed');
    container.innerHTML = '';
    
    document.getElementById('posts-feed').style.display = 'grid';
    document.getElementById('activity-feed').style.display = 'none';

    if (users.length === 0) {
        container.innerHTML = '<h3 style="text-align:center; grid-column: span 3;">No users found.</h3>';
        return;
    }

    // Get My Follows
    const storedFollows = localStorage.getItem('following');
    const myFollowingIds = new Set(storedFollows ? JSON.parse(storedFollows) : []);

    users.forEach(user => {
        if (user.id === myUserId) return; // Don't show myself

        const displayAvatar = user.profilePictureUrl || DEFAULT_AVATAR;
        const isFollowing = myFollowingIds.has(user.id);
        
        const followBtn = isFollowing 
            ? `<button class="branch__button" disabled style="background:transparent; border:1px solid var(--color-primary); cursor:default;">Following</button>`
            : `<button class="branch__button" onclick="followUser(this, ${user.id})">+ Follow</button>`;

        
        const viewPostsBtn = `<button class="btn sm" onclick="filterFeedByUser(${user.id}, '${user.username}')" style="background: var(--color-gray-900); margin-top: 0.5rem;">📄 View Posts</button>`;

        const html = `
        <article class="post" style="
            align-items: center; 
            text-align: center; 
            padding: 2rem; 
            display: flex; 
            flex-direction: column; 
            gap: 0.5rem;
            background: var(--color-gray-900); /* Darker Background */
            border: 1px solid rgba(255, 255, 255, 0.1); /* Visible Border */
            border-radius: 1rem; /* Rounded Corners */
        ">
            <div class="avatar" style="width: 80px; height: 80px; margin-bottom: 0.5rem;">
                <img src="${displayAvatar}" style="border-radius: 50%; width: 100%; height: 100%; object-fit: cover; border: 2px solid var(--color-primary);">
            </div>
            <h3>${user.username}</h3>
            <small style="opacity: 0.7;">${user.role}</small>
            
            <div style="margin-top: 1rem; display: flex; flex-direction: column; gap: 0.5rem; width: 100%;">
                ${followBtn}
                ${viewPostsBtn}
            </div>
        </article>
        `;
        container.insertAdjacentHTML('beforeend', html);
    });
}

function filterFeedByUser(userId, username) {
    document.getElementById('search-input').value = "";
    
   
    const userPosts = allActivities.filter(a => a.actionType === 'POST' && a.actor.id === userId);

   

    const container = document.getElementById('posts-feed');
    container.innerHTML = `
        <div style="grid-column: span 3; display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
            <h2>Posts by ${username}</h2>
            <button class="btn sm" onclick="loadFeed()">❌ Clear Filter</button>
        </div>
    `;

    if (userPosts.length === 0) {
        container.insertAdjacentHTML('beforeend', '<h3 style="text-align:center; grid-column: span 3;">This user has no recent posts.</h3>');
        return;
    }

    
    userPosts.forEach(act => {
        const post = act.targetPost;
        const author = act.actor;
        const displayPostImage = post.imageUrl || DEFAULT_POST_IMAGE;
        const displayAvatar = author.profilePictureUrl || DEFAULT_AVATAR;
        
        // Truncate
        let content = post.content || "";
        let readMoreHtml = '';
        if (content.length > 100) {
            content = content.substring(0, 100) + "...";
            readMoreHtml = `<a href="post.html?id=${post.id}" style="color:var(--color-primary);">Read More</a>`;
        }
        
        const html = `
        <article class="post">
            <a href="post.html?id=${post.id}">
                <div class="post__thumbnail"><img src="${displayPostImage}"></div>
            </a>
            <div class="post__info">
                <div class="post__author">
                    <div class="post__author-avatar"><img src="${displayAvatar}"></div>
                    <div class="post__author-details">
                        <h5>${author.username}</h5>
                        <small>${new Date(act.timestamp).toLocaleString()}</small>
                    </div>
                </div>
                <p>${content} ${readMoreHtml}</p>
            </div>
        </article>
        `;
        container.insertAdjacentHTML('beforeend', html);
    });
}


// INIT
loadFeed();





