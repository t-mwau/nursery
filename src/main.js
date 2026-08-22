const assetUrl = (filename) => `${import.meta.env?.BASE_URL || './'}${filename}`;

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    localStorage.removeItem(key);
    return fallback;
  }
}

function readUser() {
  const user = readStorage('kg_user', null);
  return user && typeof user === 'object' && typeof user.name === 'string' && typeof user.email === 'string'
    ? user
    : null;
}

function readInquiries() {
  const inquiries = readStorage('kg_inquiries', []);
  return Array.isArray(inquiries) ? inquiries : [];
}

// Global Application State
const state = {
  seedlings: [],
  activeFilter: 'all',
  searchQuery: '',
  currentUser: readUser(),
  inquiries: readInquiries()
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  initializeApplication();
});

async function initializeApplication() {
  // Initializations
  const heroSection = document.getElementById('home');
  heroSection.style.backgroundImage = `linear-gradient(to bottom, rgba(17, 34, 25, 0.88), rgba(17, 34, 25, 0.96)), url('${assetUrl('hero.jpg')}')`;
  try {
    const catalogueUrls = [assetUrl('seedlings.json'), './src/seedlings.json'];
    let seedlings;
    for (const catalogueUrl of catalogueUrls) {
      const response = await fetch(catalogueUrl);
      if (response.ok) {
        seedlings = await response.json();
        break;
      }
    }
    state.seedlings = Array.isArray(seedlings) ? seedlings : [];
  } catch (error) {
    console.error('Unable to load the seedling catalogue.', error);
  }

  initNavigation();
  initStatsCounters();
  initCatalogue();
  initAccordions();
  initLightbox();
  initChatbot();
  initContactForm();
  initAuthPortal();
  initHeroAuth();

  // Initialize Lucide Icons
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

/* ==========================================================================
   1. Sticky & Mobile Navigation
   ========================================================================== */
function initNavigation() {
  const header = document.querySelector('.main-header');
  const mobileToggle = document.getElementById('mobileToggle');
  const navMenu = document.getElementById('navMenu');
  const navLinks = document.querySelectorAll('.nav-link');

  // Sticky header on scroll
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  });

  // Mobile menu toggle
  mobileToggle.addEventListener('click', () => {
    navMenu.classList.toggle('active');
    const isMenuOpen = navMenu.classList.contains('active');
    mobileToggle.innerHTML = isMenuOpen 
      ? `<i data-lucide="x"></i>` 
      : `<i data-lucide="menu"></i>`;
    if (window.lucide) window.lucide.createIcons();
  });

  // Close mobile menu on nav link click
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      // Manage active navigation classes
      navLinks.forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      
      navMenu.classList.remove('active');
      mobileToggle.innerHTML = `<i data-lucide="menu"></i>`;
      if (window.lucide) window.lucide.createIcons();
    });
  });

  // Scroll active detection using Intersection Observer
  const sections = document.querySelectorAll('section');
  const observerOptions = {
    root: null,
    rootMargin: '-20% 0px -60% 0px',
    threshold: 0
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('id');
        navLinks.forEach(link => {
          if (link.getAttribute('href') === `#${id}`) {
            link.classList.add('active');
          } else {
            link.classList.remove('active');
          }
        });
      }
    });
  }, observerOptions);

  sections.forEach(section => observer.observe(section));
}

/* ==========================================================================
   2. Statistics Counter Animations
   ========================================================================== */
function initStatsCounters() {
  const statNumbers = document.querySelectorAll('.stat-number, .h-num');
  
  const animateCounter = (el) => {
    const target = parseInt(el.getAttribute('data-target'), 10);
    const duration = 2000; // 2 seconds
    const stepTime = 30;
    const steps = duration / stepTime;
    const increment = target / steps;
    let current = 0;

    const timer = setInterval(() => {
      current += increment;
      if (current >= target) {
        clearInterval(timer);
        el.innerText = target.toLocaleString() + (el.innerText.includes('%') ? '%' : '+');
      } else {
        el.innerText = Math.floor(current).toLocaleString() + (el.innerText.includes('%') ? '%' : '+');
      }
    }, stepTime);
  };

  const observer = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  statNumbers.forEach(num => observer.observe(num));
}

/* ==========================================================================
   3. Seedlings Catalogue Logic
   ========================================================================== */
function initCatalogue() {
  const seedlingsGrid = document.getElementById('seedlingsGrid');
  const searchInput = document.getElementById('catalogueSearch');
  const filterBtns = document.querySelectorAll('.filter-btn');
  const modal = document.getElementById('seedlingModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  
  // Render seedling list
  renderSeedlings();

  // Search input filtering
  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value.toLowerCase();
    renderSeedlings();
  });

  // Category filter button click
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.activeFilter = btn.getAttribute('data-filter');
      renderSeedlings();
    });
  });

  // Close details modal
  modalCloseBtn.addEventListener('click', () => {
    modal.classList.remove('active');
  });

  // Close details modal clicking on overlay
  modal.querySelector('.modal-overlay').addEventListener('click', () => {
    modal.classList.remove('active');
  });
}

function renderSeedlings() {
  const seedlingsGrid = document.getElementById('seedlingsGrid');
  
  // Filter seedlings
  const filtered = state.seedlings.filter(seedling => {
    const matchesCategory = state.activeFilter === 'all' || seedling.category === state.activeFilter;
    const matchesSearch = seedling.name.toLowerCase().includes(state.searchQuery) || 
                          seedling.scientificName.toLowerCase().includes(state.searchQuery) ||
                          seedling.description.toLowerCase().includes(state.searchQuery);
    return matchesCategory && matchesSearch;
  });

  if (filtered.length === 0) {
    seedlingsGrid.innerHTML = `
      <div class="loading-state">
        <p>No seedlings match your filter criteria. Try searching something else!</p>
      </div>
    `;
    return;
  }

  seedlingsGrid.innerHTML = filtered.map(seedling => `
    <div class="seedling-card" data-id="${seedling.id}">
      <div class="seedling-img-wrapper">
        <img src="${assetUrl(seedling.image)}" onerror="this.onerror=null;this.src='${assetUrl('hero.jpg')}'" alt="${seedling.name}" loading="lazy" />
        <span class="seedling-cat-badge">${seedling.category}</span>
      </div>
      <div class="seedling-info">
        <span class="seedling-sci">${seedling.scientificName}</span>
        <h4>${seedling.name}</h4>
        <p class="seedling-desc">${seedling.description}</p>
        <div class="seedling-footer">
          <span class="seedling-price">KES ${seedling.price}</span>
          <button class="btn-text view-details-btn">Details <i data-lucide="eye" style="width:16px;height:16px;"></i></button>
        </div>
      </div>
    </div>
  `).join('');

  if (window.lucide) window.lucide.createIcons();

  // Attach click listener for details
  const cards = seedlingsGrid.querySelectorAll('.seedling-card');
  cards.forEach(card => {
    card.querySelector('.view-details-btn').addEventListener('click', () => {
      const id = card.getAttribute('data-id');
      const item = state.seedlings.find(s => s.id === id);
      showSeedlingDetails(item);
    });
  });
}

function showSeedlingDetails(seedling) {
  const modal = document.getElementById('seedlingModal');
  const modalContent = document.getElementById('modalContent');

  modalContent.innerHTML = `
    <div class="modal-seedling-detail">
      <div>
        <img src="${assetUrl(seedling.image)}" onerror="this.onerror=null;this.src='${assetUrl('hero.jpg')}'" class="modal-seedling-img" alt="${seedling.name}" />
        <div class="modal-seedling-specs">
          <div class="spec-row">
            <span class="spec-lbl">Growth Rate</span>
            <span class="spec-val">${seedling.growthRate}</span>
          </div>
          <div class="spec-row">
            <span class="spec-lbl">Water Need</span>
            <span class="spec-val">${seedling.waterRequirement}</span>
          </div>
          <div class="spec-row">
            <span class="spec-lbl">Sunlight</span>
            <span class="spec-val">${seedling.sunlight}</span>
          </div>
          <div class="spec-row">
            <span class="spec-lbl">Scientific Name</span>
            <span class="spec-val">${seedling.scientificName}</span>
          </div>
        </div>
      </div>
      <div>
        <span class="badge">${seedling.category}</span>
        <h3 style="margin-bottom:10px;">${seedling.name}</h3>
        <p style="font-size: 20px; font-weight:700; color:var(--accent); margin-bottom:15px;">KES ${seedling.price} each</p>
        <p style="color:var(--text-light); margin-bottom:20px; font-size:15px;">${seedling.description}</p>
        
        <div style="background-color:rgba(40,110,80,0.06); padding:15px; border-radius: var(--border-radius-sm); border-left:4px solid var(--primary); margin-bottom:25px;">
          <h5 style="color:var(--primary); font-size:14px; margin-bottom:5px;">Care Tip:</h5>
          <p style="font-size:13px; margin-bottom:0; color:var(--text-dark);">${seedling.careTip}</p>
        </div>

        <button class="btn btn-primary w-full" id="inquireSeedlingBtn">
          Ask About Availability <i data-lucide="message-square"></i>
        </button>
      </div>
    </div>
  `;

  if (window.lucide) window.lucide.createIcons();
  modal.classList.add('active');

  // Wire up Ask availability inquiry button
  document.getElementById('inquireSeedlingBtn').addEventListener('click', () => {
    modal.classList.remove('active');
    
    // Auto populate contact form message
    const contactMsg = document.getElementById('clientMessage');
    contactMsg.value = `Hello Konza Greens, I am interested in inquiring about the availability of ${seedling.name} (${seedling.scientificName}) seedlings. Please provide details on bulk pricing and availability.`;
    
    // Scroll to contact section
    document.getElementById('contact').scrollIntoView({ behavior: 'smooth' });
    contactMsg.focus();
  });
}

/* ==========================================================================
   4. Accordions (FAQ & Guides)
   ========================================================================== */
function initAccordions() {
  const guideItems = document.querySelectorAll('.guide-item');
  const faqItems = document.querySelectorAll('.faq-item');

  // Toggle guide items
  guideItems.forEach(item => {
    item.querySelector('.guide-header').addEventListener('click', () => {
      const isActive = item.classList.contains('active');
      guideItems.forEach(i => i.classList.remove('active'));
      if (!isActive) {
        item.classList.add('active');
      }
    });
  });

  // Toggle FAQ items
  faqItems.forEach(item => {
    item.querySelector('.faq-header').addEventListener('click', () => {
      const isActive = item.classList.contains('active');
      faqItems.forEach(i => i.classList.remove('active'));
      if (!isActive) {
        item.classList.add('active');
      }
    });
  });
}

/* ==========================================================================
   5. Gallery Lightbox Logic
   ========================================================================== */
function initLightbox() {
  const lightbox = document.getElementById('lightboxModal');
  const lightboxImg = document.getElementById('lightboxImage');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxClose = document.getElementById('lightboxCloseBtn');
  const galleryItems = document.querySelectorAll('.gallery-item');

  galleryItems.forEach(item => {
    item.addEventListener('click', () => {
      const imgSrc = item.getAttribute('data-image');
      const caption = item.getAttribute('data-caption');
      
      lightbox.style.display = 'flex';
      lightboxImg.src = imgSrc;
      lightboxCaption.innerText = caption;
    });
  });

  lightboxClose.addEventListener('click', () => {
    lightbox.style.display = 'none';
  });

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) {
      lightbox.style.display = 'none';
    }
  });
}

/* ==========================================================================
   6. AI Tree Assistant Chatbot
   ========================================================================== */
function initChatbot() {
  const chatMessages = document.getElementById('chatMessages');
  const chatForm = document.getElementById('chatForm');
  const chatInput = document.getElementById('chatInput');
  const suggestBtns = document.querySelectorAll('.suggest-btn');

  // Pre-coded intelligent responses matching local Kenyan context
  const responses = {
    dry: "For dry areas like Konza, yellow fever acacia (Acacia xanthophloea), Giant Bamboo, Neem tree, and Moringa oleifera are highly drought-tolerant. Moringa is nutrient-dense and grows rapidly with minimal watering.",
    water: "Young seedlings need watering 2-3 times a week (approx. 5-10 liters per seedling). Over-watering causes root rot, so ensure good soil drainage. Apply mulch (dry grass) around the root base to preserve moisture.",
    avocado: "Grafted Hass avocado seedlings thrive in well-drained, organically fertilized soil. They start fruiting within 2-3 years. Plant them in holes 2ft x 2ft wide. Ensure protection from cold drafts and wind when young.",
    hedge: "For dense, premium security hedges, Cypress (Cupressus lusitanica) or Kei Apple are excellent. Plant cypress seedlings spaced at 1 foot apart for a tight, wind-breaking hedge.",
    bamboo: "Giant Bamboo is excellent for slopes, riverbanks, and timber harvesting. It holds soil firmly and shoots very fast. Space them 5m x 5m for plantation commercial forestry.",
    price: "Our exotic timber seedlings (Cypress, Eucalyptus, Grevillea) range from KES 30 - 50. Grafted fruits (Avocados, Mangoes) are KES 150 each. We offer substantial discounts for bulk orders over 1,000 seedlings.",
    soil: "Prepare planting holes 2ft deep x 2ft wide. Mix topsoil with 1 bucket of organic manure. Adding ash or sand helps optimize soil texture and drainage."
  };

  const handleUserMessage = (msgText) => {
    // Render user message
    appendMessage(msgText, 'user-message');
    chatInput.value = '';

    // Scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;

    // Simulate typing delay
    setTimeout(() => {
      const responseText = matchResponse(msgText);
      appendMessage(responseText, 'bot-message');
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }, 800);
  };

  const matchResponse = (query) => {
    const text = query.toLowerCase();
    if (text.includes('dry') || text.includes('desert') || text.includes('water-saving')) return responses.dry;
    if (text.includes('water') || text.includes('irrigate') || text.includes('watering')) return responses.water;
    if (text.includes('avocado') || text.includes('fruit') || text.includes('mango')) return responses.avocado;
    if (text.includes('hedge') || text.includes('fence') || text.includes('security')) return responses.hedge;
    if (text.includes('bamboo') || text.includes('riverbank') || text.includes('soil erosion')) return responses.bamboo;
    if (text.includes('price') || text.includes('cost') || text.includes('buy') || text.includes('cheap')) return responses.price;
    if (text.includes('soil') || text.includes('manure') || text.includes('hole')) return responses.soil;

    return "That's a great forestry question! At Konza Greens, we encourage using climate-adapted organic soils, pruning lower branches to maximize straight timber, and applying mulching. Feel free to contact our support desk at +254 728 606 840 for direct arborist mapping.";
  };

  const appendMessage = (text, typeClass) => {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${typeClass}`;
    msgDiv.innerHTML = `<p>${text}</p>`;
    chatMessages.appendChild(msgDiv);
  };

  // Click suggestions
  suggestBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      handleUserMessage(btn.innerText);
    });
  });

  // Submit chat form
  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (text) {
      handleUserMessage(text);
    }
  });
}

/* ==========================================================================
   7. Contact Form & WhatsApp Redirect
   ========================================================================== */
function initContactForm() {
  const form = document.getElementById('contactForm');
  const whatsappBtn = document.getElementById('whatsappDirectBtn');

  const validateField = (input, errorEl) => {
    if (!input.value.trim()) {
      input.parentElement.classList.add('has-error');
      return false;
    } else {
      input.parentElement.classList.remove('has-error');
      return true;
    }
  };

  const validateEmail = (input) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!re.test(input.value.trim())) {
      input.parentElement.classList.add('has-error');
      return false;
    } else {
      input.parentElement.classList.remove('has-error');
      return true;
    }
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('clientName');
    const email = document.getElementById('clientEmail');
    const message = document.getElementById('clientMessage');

    const isNameValid = validateField(name);
    const isEmailValid = validateEmail(email);
    const isMsgValid = validateField(message);

    if (isNameValid && isEmailValid && isMsgValid) {
      // Record inquiry in system state & localstorage
      const newInquiry = {
        id: 'inq-' + Date.now(),
        clientName: name.value.trim(),
        email: email.value.trim(),
        message: message.value.trim(),
        date: new Date().toLocaleDateString(),
        status: 'Pending'
      };
      
      state.inquiries.push(newInquiry);
      localStorage.setItem('kg_inquiries', JSON.stringify(state.inquiries));

      // Show alert & update dashboard
      alert(`Thank you, ${name.value}! Your inquiry has been submitted. Our nursery managers will email you at ${email.value} within 24 hours.`);
      
      // Update Dashboard if logged in
      updateDashboardUI();
      
      // Reset form
      form.reset();
    }
  });

  // Direct WhatsApp Link Generator
  whatsappBtn.addEventListener('click', () => {
    const name = document.getElementById('clientName').value.trim() || 'Valued Farmer';
    const msg = document.getElementById('clientMessage').value.trim() || 'I would like to inquire about tree seedlings availability.';
    const text = `Hello Konza Greens! My name is ${name}. ${msg}`;
    const encodedText = encodeURIComponent(text);
    
    // WhatsApp redirect to +254 728 606 840
    window.open(`https://wa.me/254728606840?text=${encodedText}`, '_blank');
  });
}

/* ==========================================================================
   8. Mock Client Portal & Customer Dashboard
   ========================================================================== */
function initAuthPortal() {
  const authNavBtn = document.getElementById('authNavBtn');
  const authModal = document.getElementById('authModal');
  const authCloseBtn = document.getElementById('authModalCloseBtn');
  const tabBtns = document.querySelectorAll('.auth-tab');
  const panels = document.querySelectorAll('.auth-panel');

  const loginForm = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');
  const logoutBtn = document.getElementById('logoutBtn');

  // Trigger login modal
  authNavBtn.addEventListener('click', () => {
    authModal.classList.add('active');
    
    // Check if user is logged in
    if (state.currentUser) {
      showDashboard();
    } else {
      showPanel('login');
    }
  });

  authCloseBtn.addEventListener('click', () => {
    authModal.classList.remove('active');
  });

  // Switch tab buttons (Login vs Signup)
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.getAttribute('data-tab');
      showPanel(target);
    });
  });

  // Handles mock Signup Form
  signupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('signUpName').value.trim();
    const email = document.getElementById('signUpEmail').value.trim();
    const password = document.getElementById('signUpPassword').value;

    const user = { name, email };
    state.currentUser = user;
    localStorage.setItem('kg_user', JSON.stringify(user));
    
    signupForm.reset();
    syncUserLoginState();
    authModal.classList.remove('active');
  });

  // Handles mock Login Form
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    
    // Mock successful login using the entered email/name
    const name = email.split('@')[0];
    const user = { name: name.charAt(0).toUpperCase() + name.slice(1), email };
    
    state.currentUser = user;
    localStorage.setItem('kg_user', JSON.stringify(user));
    
    loginForm.reset();
    syncUserLoginState();
    authModal.classList.remove('active');
  });

  // Handles logout
  logoutBtn.addEventListener('click', () => {
    state.currentUser = null;
    localStorage.removeItem('kg_user');
    syncUserLoginState();
  });

  function showPanel(panelId) {
    panels.forEach(p => p.classList.remove('active'));
    document.getElementById(`${panelId}Panel`).classList.add('active');
    
    // Manage tab headers visibility
    const headerBlock = document.getElementById('authTabsHeader');
    if (panelId === 'dashboard') {
      headerBlock.style.display = 'none';
    } else {
      headerBlock.style.display = 'flex';
      // Ensure matching tab button is highlighted
      tabBtns.forEach(btn => {
        if (btn.getAttribute('data-tab') === panelId) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
      });
    }
  }

  function showDashboard() {
    showPanel('dashboard');
    updateDashboardUI();
    
    // Update main navigation button text to customer name
    authNavBtn.innerHTML = `<i data-lucide="layout-dashboard"></i> ${state.currentUser.name}'s Portal`;
    if (window.lucide) window.lucide.createIcons();
  }

  // Handle page load state (if already logged in, show username in Nav button)
  syncUserLoginState();
}

function updateDashboardUI() {
  if (!state.currentUser) return;

  const dashName = document.getElementById('dashClientName');
  const countVal = document.getElementById('dashInquiriesCount');
  const co2Val = document.getElementById('dashCo2Saved');
  const listEl = document.getElementById('dashInquiriesList');

  // Update client name
  dashName.innerText = state.currentUser.name;

  // Filter client-specific inquiries (if matches email)
  const clientInquiries = state.inquiries.filter(i => i.email.toLowerCase() === state.currentUser.email.toLowerCase());
  
  countVal.innerText = clientInquiries.length;
  
  // Calculate gamified CO2 offset potential (22 kg of CO2 per tree per year!)
  co2Val.innerText = (clientInquiries.length * 22) + ' kg/year';

  if (clientInquiries.length === 0) {
    listEl.innerHTML = `<p class="text-muted" style="font-size:13px;">You haven't submitted any seedling inquiries yet. Search our catalogue and click 'Ask about availability'.</p>`;
  } else {
    listEl.innerHTML = clientInquiries.map(inq => `
      <div class="inquiry-item">
        <div>
          <strong style="display:block;">Seedling Request</strong>
          <span class="inquiry-item-date">${inq.date}</span>
        </div>
        <span class="inquiry-item-status">${inq.status}</span>
      </div>
    `).join('');
  }
}

/* ==========================================================================
   9. Hero Fold Signup & Login Interactions
   ========================================================================== */
function initHeroAuth() {
  const tabs = document.querySelectorAll('.hero-auth-tab');
  const forms = document.querySelectorAll('.hero-auth-form');
  const signupForm = document.getElementById('heroSignupForm');
  const loginForm = document.getElementById('heroLoginForm');
  const logoutBtn = document.getElementById('heroLogoutBtn');

  // Handle Tab Switch inside Hero Card
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      forms.forEach(f => f.classList.remove('active'));

      tab.classList.add('active');
      const targetTab = tab.getAttribute('data-hero-tab');
      document.getElementById(`hero${targetTab.charAt(0).toUpperCase() + targetTab.slice(1)}Form`).classList.add('active');
    });
  });

  // SignUp Form Submit Handler
  signupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('heroSignUpName').value.trim();
    const email = document.getElementById('heroSignUpEmail').value.trim();
    const password = document.getElementById('heroSignUpPassword').value;
    const confirmPassword = document.getElementById('heroSignUpConfirmPassword').value;
    const errorEl = document.getElementById('heroConfirmPasswordError');

    if (password !== confirmPassword) {
      errorEl.style.display = 'block';
      document.getElementById('heroSignUpConfirmPassword').parentElement.classList.add('has-error');
      return;
    }

    errorEl.style.display = 'none';
    document.getElementById('heroSignUpConfirmPassword').parentElement.classList.remove('has-error');

    // Successful mock sign up
    const user = { name, email };
    state.currentUser = user;
    localStorage.setItem('kg_user', JSON.stringify(user));

    signupForm.reset();
    syncUserLoginState();
  });

  // Login Form Submit Handler
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('heroLoginEmail').value.trim();

    // Mock login credentials success
    const name = email.split('@')[0];
    const user = { name: name.charAt(0).toUpperCase() + name.slice(1), email };
    
    state.currentUser = user;
    localStorage.setItem('kg_user', JSON.stringify(user));

    loginForm.reset();
    syncUserLoginState();
  });

  // Logout Handler
  logoutBtn.addEventListener('click', () => {
    state.currentUser = null;
    localStorage.removeItem('kg_user');
    syncUserLoginState();
  });
}

// Global Synchronization of Login States across Hero Card, Nav bar, and Client Portal Modal
function syncUserLoginState() {
  const authNavBtn = document.getElementById('authNavBtn');
  const heroCard = document.getElementById('heroAuthCard');
  const heroTabs = document.getElementById('heroAuthTabs');
  const heroForms = document.querySelectorAll('.hero-auth-form');
  const heroDashboard = document.getElementById('heroDashboardView');
  
  const modalPanels = document.querySelectorAll('.auth-panel');
  const modalTabs = document.getElementById('authTabsHeader');

  if (state.currentUser) {
    // 1. Update Navigation Portal Trigger
    authNavBtn.innerHTML = `<i data-lucide="layout-dashboard"></i> ${state.currentUser.name}'s Portal`;
    
    // 2. Update Hero Authentication Card
    heroTabs.style.display = 'none';
    heroForms.forEach(f => f.classList.remove('active'));
    heroDashboard.classList.add('active');
    document.getElementById('heroDashClientName').innerText = state.currentUser.name;

    // Filter inquiries count & estimate CO2 offset for this user
    const clientInquiries = state.inquiries.filter(i => i.email.toLowerCase() === state.currentUser.email.toLowerCase());
    document.getElementById('heroDashInquiries').innerText = clientInquiries.length;
    document.getElementById('heroDashOffset').innerText = (clientInquiries.length * 22) + ' kg';

    // 3. Update Modal Portal Dashboard View
    modalTabs.style.display = 'none';
    modalPanels.forEach(p => p.classList.remove('active'));
    document.getElementById('dashboardPanel').classList.add('active');
    updateDashboardUI();
  } else {
    // 1. Reset Navigation Trigger
    authNavBtn.innerHTML = `<i data-lucide="user"></i> Client Portal`;

    // 2. Reset Hero Card back to Forms
    heroTabs.style.display = 'flex';
    heroDashboard.classList.remove('active');
    
    // Highlight default Create Account tab and signup form
    document.querySelectorAll('.hero-auth-tab').forEach(t => t.classList.remove('active'));
    document.querySelector('[data-hero-tab="signup"]').classList.add('active');
    heroForms.forEach(f => f.classList.remove('active'));
    document.getElementById('heroSignupForm').classList.add('active');

    // 3. Reset Modal Portal back to Login Tab
    modalTabs.style.display = 'flex';
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    document.querySelector('[data-tab="login"]').classList.add('active');
    modalPanels.forEach(p => p.classList.remove('active'));
    document.getElementById('loginPanel').classList.add('active');
  }

  if (window.lucide) window.lucide.createIcons();
}
