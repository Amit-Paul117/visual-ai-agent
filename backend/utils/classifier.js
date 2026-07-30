/**
 * Server-side rule-based classifier.
 * Used as a fallback / validation layer in case a client sends no category,
 * or to reclassify data server-side. Mirrors the extension's classifier.js.
 */

const CATEGORY_RULES = {
  Coding: {
    domains: [
      "github.com", "gitlab.com", "bitbucket.org", "stackoverflow.com",
      "stackexchange.com", "leetcode.com", "codepen.io", "replit.com",
      "codesandbox.io", "npmjs.com", "developer.mozilla.org", "w3schools.com",
      "vercel.com", "netlify.com", "jsfiddle.net", "hackerrank.com"
    ],
    keywords: ["code", "programming", "developer", "api docs", "documentation", "repo", "pull request", "commit"]
  },
  Learning: {
    domains: [
      "coursera.org", "udemy.com", "edx.org", "khanacademy.org",
      "udacity.com", "pluralsight.com", "codecademy.com", "duolingo.com",
      "wikipedia.org", "scholar.google.com", "brilliant.org"
    ],
    keywords: ["course", "tutorial", "lecture", "learn", "study", "quiz", "certification"]
  },
  Shopping: {
    domains: [
      "amazon.com", "amazon.in", "flipkart.com", "ebay.com", "etsy.com",
      "myntra.com", "walmart.com", "aliexpress.com", "shopify.com", "nykaa.com"
    ],
    keywords: ["cart", "checkout", "price", "buy now", "add to cart", "order", "deal", "discount"]
  },
  Entertainment: {
    domains: [
      "youtube.com", "netflix.com", "hotstar.com", "primevideo.com",
      "spotify.com", "twitch.tv", "hulu.com", "disneyplus.com",
      "instagram.com", "tiktok.com", "reddit.com", "9gag.com"
    ],
    keywords: ["watch", "stream", "movie", "episode", "playlist", "music", "video", "meme"]
  },
  Communication: {
    domains: [
      "gmail.com", "mail.google.com", "outlook.com", "slack.com",
      "discord.com", "web.whatsapp.com", "web.telegram.org", "teams.microsoft.com",
      "zoom.us", "meet.google.com", "messenger.com"
    ],
    keywords: ["inbox", "message", "chat", "email", "meeting", "call"]
  },
  Professional: {
    domains: [
      "linkedin.com", "indeed.com", "glassdoor.com", "notion.so",
      "atlassian.com", "jira.com", "trello.com", "asana.com",
      "salesforce.com", "docs.google.com", "sheets.google.com", "office.com"
    ],
    keywords: ["resume", "job", "career", "project", "task", "invoice", "client", "proposal"]
  }
};

function classifyPage(url = "", title = "") {
  const lowerUrl = url.toLowerCase();
  const lowerTitle = title.toLowerCase();

  let hostname = "";
  try {
    hostname = new URL(url).hostname.replace("www.", "");
  } catch (e) {
    hostname = "";
  }

  let bestCategory = "Other";
  let bestScore = 0;

  for (const [category, rules] of Object.entries(CATEGORY_RULES)) {
    let score = 0;

    for (const domain of rules.domains) {
      if (hostname.includes(domain)) {
        score += 70;
        break;
      }
    }

    for (const keyword of rules.keywords) {
      if (lowerUrl.includes(keyword) || lowerTitle.includes(keyword)) {
        score += 12;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestCategory = category;
    }
  }

  const confidence = bestScore === 0 ? 0.4 : Math.min(0.98, bestScore / 100);
  return { category: bestCategory, confidence: Number(confidence.toFixed(2)) };
}

module.exports = { classifyPage };
