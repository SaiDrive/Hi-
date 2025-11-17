# Contributing to Brand Ambassador

Thank you for your interest in contributing to the Brand Ambassador project! This document provides guidelines and instructions for contributing.

## Code of Conduct

By participating in this project, you agree to maintain a respectful and inclusive environment for everyone.

## How to Contribute

### Reporting Bugs

If you find a bug, please create an issue with:
- A clear, descriptive title
- Detailed steps to reproduce the issue
- Expected behavior vs. actual behavior
- Your environment (OS, Node.js version, etc.)
- Any relevant logs or screenshots

### Suggesting Features

We welcome feature suggestions! Please create an issue with:
- A clear description of the feature
- The problem it solves
- Any implementation ideas you have
- Examples of similar features in other projects (if applicable)

### Pull Requests

1. **Fork the repository** and create your branch from `main`
2. **Make your changes** following our coding standards
3. **Test your changes** thoroughly
4. **Update documentation** if needed
5. **Write clear commit messages**
6. **Submit a pull request**

## Development Setup

1. Clone your fork:
```bash
git clone https://github.com/YOUR_USERNAME/Hi-.git
cd Hi-
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. Run the development server:
```bash
npm run dev
```

## Coding Standards

### JavaScript Style Guide

- Use ES6+ features
- Follow the ESLint configuration
- Use meaningful variable and function names
- Add comments for complex logic
- Keep functions small and focused

### Formatting

- 2 spaces for indentation
- Single quotes for strings
- Semicolons at the end of statements
- Run `npm run lint` before committing

### Example

```javascript
// Good
async function generateContent(topic, platform) {
  try {
    const result = await vertexAI.generateSocialMediaPost(topic, platform);
    return result;
  } catch (error) {
    console.error('Error generating content:', error);
    throw error;
  }
}

// Bad
async function gen(t,p){
  return await vertexAI.generateSocialMediaPost(t,p)
}
```

## Testing

Currently, the project uses manual testing. We welcome contributions to add automated tests!

### Manual Testing Checklist

- [ ] Content generation works for all platforms
- [ ] Approval/rejection workflow functions correctly
- [ ] Scheduling saves to Firestore properly
- [ ] Cloud Run agent processes scheduled posts
- [ ] Error handling works as expected
- [ ] UI displays data correctly

## Documentation

When adding features, please update:
- README.md (if user-facing feature)
- ARCHITECTURE.md (if changing architecture)
- DEPLOYMENT.md (if changing deployment)
- Code comments (for complex logic)

## Commit Messages

Write clear, concise commit messages:

```
Good:
- "Add support for LinkedIn platform"
- "Fix image upload error handling"
- "Update Firestore security rules"

Bad:
- "fix bug"
- "updates"
- "changes"
```

### Commit Message Format

```
<type>: <subject>

<body (optional)>

<footer (optional)>
```

Types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting)
- `refactor`: Code refactoring
- `test`: Adding tests
- `chore`: Build process or auxiliary tool changes

## Project Structure

```
Hi-/
├── src/               # Source code
│   ├── api/          # API server
│   ├── services/     # Service layer
│   └── utils/        # Utility functions
├── functions/        # Cloud Functions
├── frontend/         # Web UI
├── config/          # Configuration files
└── docs/            # Additional documentation
```

## Adding New Features

### Adding a New Social Media Platform

1. Update `social-media-service.js` with platform-specific method
2. Add platform to UI dropdown in `frontend/index.html`
3. Update platform limits in `vertexai-service.js`
4. Update documentation
5. Test end-to-end workflow

### Adding New AI Models

1. Add model configuration to `vertexai-service.js`
2. Create method for new model
3. Update API routes if needed
4. Update documentation
5. Test generation quality

## Review Process

1. All pull requests require review before merging
2. Address all review comments
3. Ensure CI checks pass (when implemented)
4. Squash commits if requested
5. Keep PR scope focused and small

## Questions?

If you have questions about contributing:
- Open an issue with the `question` label
- Check existing issues and discussions
- Review the documentation

## License

By contributing to Brand Ambassador, you agree that your contributions will be licensed under the same license as the project (see LICENSE file).

## Recognition

Contributors will be recognized in:
- README.md contributors section
- Release notes
- Project documentation

Thank you for contributing to Brand Ambassador! 🎯
