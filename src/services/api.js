const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  "http://localhost:7000/api";

async function request(endpoint, options = {}) {
  const { method = "GET", body, token } = options;

  const headers = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    throw new Error(
      "Unable to connect to the server. Please make sure the backend is running."
    );
  }

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error("Invalid response received from server.");
  }

  if (!response.ok) {
    throw new Error(
      data?.message ||
        `Request failed with status ${response.status}`
    );
  }

  return data;
}

export const api = {
  // =========================
  // AUTH
  // =========================

  register({ name, email, phone }) {
    return request("/auth/register", {
      method: "POST",
      body: { name, email, phone },
    });
  },

  sendOtp(form) {
    return this.register(form);
  },

  verifyOtp(userId, otpCode) {
    return request("/auth/verify-otp", {
      method: "POST",
      body: { userId, otpCode },
    });
  },

  resendOtp(userId) {
    return request("/auth/resend-otp", {
      method: "POST",
      body: { userId },
    });
  },

  acceptTerms(token) {
    return request("/auth/accept-terms", {
      method: "POST",
      token,
    });
  },

  getMe(token) {
    return request("/auth/me", {
      method: "GET",
      token,
    });
  },

  // =========================
  // DOMAINS
  // =========================

  getDomains(token) {
    return request("/domains", {
      method: "GET",
      token,
    });
  },

  getDomainById(domainId, token) {
    return request(`/domains/${domainId}`, {
      method: "GET",
      token,
    });
  },

  // =========================
  // QUESTIONS
  // =========================

  getQuestions(domainId, token) {
    return request(`/questions/${domainId}`, {
      method: "GET",
      token,
    });
  },

  // =========================
  // EXAMS
  // =========================

  getActiveExam(token) {
    return request("/exams/active", {
      method: "GET",
      token,
    });
  },

  startExam(domainId, token) {
    return request("/exams/start", {
      method: "POST",
      token,
      body: { domainId },
    });
  },

  submitAnswer(payload, token) {
    return request("/exams/answer", {
      method: "POST",
      token,
      body: payload,
    });
  },

  finishExam(token, examId) {
    return request(`/exams/${examId}/finish`, {
      method: "POST",
      token,
    });
  },

  getExamResult(token, examId) {
    return request(`/exams/${examId}/result`, {
      method: "GET",
      token,
    });
  },

  // =========================
  // ADMIN
  // =========================

  admin: {
    login(credentials) {
      return request("/admin/login", {
        method: "POST",
        body: credentials,
      });
    },

    getStats(token) {
      return request("/admin/stats", {
        method: "GET",
        token,
      });
    },

    getDomains(token) {
      return request("/admin/domains", {
        method: "GET",
        token,
      });
    },

    getDomain(id, token) {
      return request(`/admin/domains/${id}`, {
        method: "GET",
        token,
      });
    },

    createDomain(data, token) {
      return request("/admin/domains", {
        method: "POST",
        body: data,
        token,
      });
    },

    updateDomain(id, data, token) {
      return request(`/admin/domains/${id}`, {
        method: "PUT",
        body: data,
        token,
      });
    },

    deleteDomain(id, token) {
      return request(`/admin/domains/${id}`, {
        method: "DELETE",
        token,
      });
    },

    getQuestions(token) {
      return request("/admin/questions", {
        method: "GET",
        token,
      });
    },

    getQuestion(id, token) {
      return request(`/admin/questions/${id}`, {
        method: "GET",
        token,
      });
    },

    getQuestionsByDomain(domainId, token) {
      return request(
        `/admin/questions/domain/${domainId}`,
        {
          method: "GET",
          token,
        }
      );
    },

    updateQuestion(id, data, token) {
      return request(`/admin/questions/${id}`, {
        method: "PUT",
        body: data,
        token,
      });
    },

    deleteQuestion(id, token) {
      return request(`/admin/questions/${id}`, {
        method: "DELETE",
        token,
      });
    },

    getExams(token) {
      return request("/admin/exams", {
        method: "GET",
        token,
      });

    },


getExams(token) {
  return request("/admin/exams", {
    method: "GET",
    token,
  });
},

getExam(id, token) {
  return request(`/admin/exams/${id}`, {
    method: "GET",
    token,
  });
},





    getExam(id, token) {
      return request(`/admin/exams/${id}`, {
        method: "GET",
        token,
      });
    },
  },
};



const getAllQuestions = async (
  req,
  res
) => {
  try {
    const questions =
      await Question.find()
        .populate(
          "domain",
          "name"
        )
        .sort({
          createdAt: -1,
        });

    return res.status(200).json({
      success: true,
      count: questions.length,
      questions,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};