const SubjectModel = require('../model/subjectModel');
const { sendSuccess, sendError } = require('../../../utils/response');

const createSubject = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { name, code, description, category, subcategory, icon, color, topics } = req.body;

    if (!name || !code || !category) {
      return sendError(res, 'Name, code, and category are required', 400);
    }

    // Check if subject code already exists
    const existingSubject = await SubjectModel.findByCode(code);
    if (existingSubject) {
      return sendError(res, 'Subject code already exists', 400);
    }

    const subjectData = {
      name: name.trim(),
      code: code.trim().toUpperCase(),
      description: description?.trim(),
      category: category.trim(),
      subcategory: subcategory?.trim(),
      icon,
      color: color || '#007bff',
      topics: topics || [],
      createdBy: userId
    };

    const subject = await SubjectModel.create(subjectData);
    sendSuccess(res, subject, 'Subject created successfully', 201);
  } catch (error) {
    sendError(res, 'Failed to create subject', 500, error.message);
  }
};

const getAllSubjects = async (req, res) => {
  try {
    const { 
      category, 
      subcategory, 
      status = 'active', 
      page = 1, 
      limit = 10,
      sortBy = 'name',
      search
    } = req.query;

    const query = {};
    if (category) query.category = category;
    if (subcategory) query.subcategory = subcategory;
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } }
      ];
    }

    const subjects = await SubjectModel.findWithPagination(
      query, 
      parseInt(page), 
      parseInt(limit),
      sortBy
    );
    
    const total = await SubjectModel.countDocuments(query);

    sendSuccess(res, {
      subjects,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
        totalSubjects: total,
        hasNext: parseInt(page) < Math.ceil(total / parseInt(limit)),
        hasPrev: parseInt(page) > 1
      }
    });
  } catch (error) {
    sendError(res, 'Failed to fetch subjects', 500, error.message);
  }
};

const getSubjectById = async (req, res) => {
  try {
    const { id } = req.params;
    const { includeStats } = req.query;

    if (includeStats === 'true') {
      const result = await SubjectModel.getSubjectStats(id);
      if (!result) {
        return sendError(res, 'Subject not found', 404);
      }
      sendSuccess(res, result);
    } else {
      const subject = await SubjectModel.findById(id);
      if (!subject) {
        return sendError(res, 'Subject not found', 404);
      }
      sendSuccess(res, subject);
    }
  } catch (error) {
    sendError(res, 'Failed to fetch subject', 500, error.message);
  }
};

const updateSubject = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    const updateData = { ...req.body, updatedBy: userId };

    // If code is being updated, check for uniqueness
    if (updateData.code) {
      const existingSubject = await SubjectModel.findByCode(updateData.code);
      if (existingSubject && existingSubject._id.toString() !== id) {
        return sendError(res, 'Subject code already exists', 400);
      }
      updateData.code = updateData.code.toUpperCase();
    }

    const subject = await SubjectModel.updateById(id, updateData);
    if (!subject) {
      return sendError(res, 'Subject not found', 404);
    }

    sendSuccess(res, subject, 'Subject updated successfully');
  } catch (error) {
    sendError(res, 'Failed to update subject', 500, error.message);
  }
};

const deleteSubject = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if subject has questions
    const QuestionModel = require('../model/questionModel');
    const questionCount = await QuestionModel.countBySubject(id);
    
    if (questionCount > 0) {
      return sendError(res, 'Cannot delete subject with existing questions', 400);
    }

    const subject = await SubjectModel.deleteById(id);
    if (!subject) {
      return sendError(res, 'Subject not found', 404);
    }

    sendSuccess(res, null, 'Subject deleted successfully');
  } catch (error) {
    sendError(res, 'Failed to delete subject', 500, error.message);
  }
};

const getSubjectsByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    const subjects = await SubjectModel.findByCategory(category);
    sendSuccess(res, subjects);
  } catch (error) {
    sendError(res, 'Failed to fetch subjects by category', 500, error.message);
  }
};

const addTopicToSubject = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, weightage = 1, description } = req.body;
    const userId = req.user?.id;

    if (!name) {
      return sendError(res, 'Topic name is required', 400);
    }

    const subject = await SubjectModel.findById(id);
    if (!subject) {
      return sendError(res, 'Subject not found', 404);
    }

    // Check if topic already exists
    const topicExists = subject.topics.some(topic => 
      topic.name.toLowerCase() === name.toLowerCase()
    );
    
    if (topicExists) {
      return sendError(res, 'Topic already exists in this subject', 400);
    }

    subject.topics.push({ name: name.trim(), weightage, description });
    subject.updatedBy = userId;
    await subject.save();

    sendSuccess(res, subject, 'Topic added successfully');
  } catch (error) {
    sendError(res, 'Failed to add topic', 500, error.message);
  }
};

const removeTopicFromSubject = async (req, res) => {
  try {
    const { id, topicId } = req.params;
    const userId = req.user?.id;

    const subject = await SubjectModel.findById(id);
    if (!subject) {
      return sendError(res, 'Subject not found', 404);
    }

    subject.topics = subject.topics.filter(topic => 
      topic._id.toString() !== topicId
    );
    subject.updatedBy = userId;
    await subject.save();

    sendSuccess(res, subject, 'Topic removed successfully');
  } catch (error) {
    sendError(res, 'Failed to remove topic', 500, error.message);
  }
};

module.exports = {
  createSubject,
  getAllSubjects,
  getSubjectById,
  updateSubject,
  deleteSubject,
  getSubjectsByCategory,
  addTopicToSubject,
  removeTopicFromSubject
};