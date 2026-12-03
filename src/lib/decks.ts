/**
 * Memory Manor — Starter Deck
 * 
 * Cloud Basics: 18 human-authored facts from docs/starter-deck-content.md
 * 3 facts per room, stable IDs, correct distribution.
 */

import type { Deck, Fact } from './types';

const CREATED_AT = '2026-01-15T00:00:00.000Z';

const STARTER_FACTS: Fact[] = [
  // Lobby — core concepts
  {
    id: 'fact-aws-region',
    prompt: 'What is an AWS Region?',
    answer: 'A geographic area with multiple isolated locations',
    roomId: 'lobby',
    createdAt: CREATED_AT,
  },
  {
    id: 'fact-availability-zone',
    prompt: 'What is an Availability Zone?',
    answer: 'An isolated location within an AWS Region',
    roomId: 'lobby',
    createdAt: CREATED_AT,
  },
  {
    id: 'fact-elasticity',
    prompt: 'What does elasticity mean in cloud computing?',
    answer: 'Scaling resources up or down with demand',
    roomId: 'lobby',
    createdAt: CREATED_AT,
  },

  // Library — storage and data
  {
    id: 'fact-s3',
    prompt: 'Which AWS service stores objects in buckets?',
    answer: 'Amazon S3',
    roomId: 'library',
    createdAt: CREATED_AT,
  },
  {
    id: 'fact-rds',
    prompt: 'Which AWS service is a managed relational database?',
    answer: 'Amazon RDS',
    roomId: 'library',
    createdAt: CREATED_AT,
  },
  {
    id: 'fact-dynamodb',
    prompt: 'Which AWS service is a NoSQL key-value and document database?',
    answer: 'Amazon DynamoDB',
    roomId: 'library',
    createdAt: CREATED_AT,
  },

  // Kitchen — compute
  {
    id: 'fact-ec2',
    prompt: 'Which AWS service provides resizable virtual servers?',
    answer: 'Amazon EC2',
    roomId: 'kitchen',
    createdAt: CREATED_AT,
  },
  {
    id: 'fact-lambda',
    prompt: 'Which AWS service runs code without provisioning servers?',
    answer: 'AWS Lambda',
    roomId: 'kitchen',
    createdAt: CREATED_AT,
  },
  {
    id: 'fact-eks',
    prompt: 'Which AWS service runs managed Kubernetes?',
    answer: 'Amazon EKS',
    roomId: 'kitchen',
    createdAt: CREATED_AT,
  },

  // Tower — networking and delivery
  {
    id: 'fact-vpc',
    prompt: 'Which AWS service creates an isolated virtual network?',
    answer: 'Amazon VPC',
    roomId: 'tower',
    createdAt: CREATED_AT,
  },
  {
    id: 'fact-cloudfront',
    prompt: 'Which AWS service is a content delivery network?',
    answer: 'Amazon CloudFront',
    roomId: 'tower',
    createdAt: CREATED_AT,
  },
  {
    id: 'fact-route53',
    prompt: 'Which AWS service provides DNS routing?',
    answer: 'Amazon Route 53',
    roomId: 'tower',
    createdAt: CREATED_AT,
  },

  // Greenhouse — operations
  {
    id: 'fact-cloudwatch',
    prompt: 'Which AWS service collects metrics, logs, and alarms?',
    answer: 'Amazon CloudWatch',
    roomId: 'greenhouse',
    createdAt: CREATED_AT,
  },
  {
    id: 'fact-cloudformation',
    prompt: 'Which AWS service defines infrastructure as code with templates?',
    answer: 'AWS CloudFormation',
    roomId: 'greenhouse',
    createdAt: CREATED_AT,
  },
  {
    id: 'fact-elb',
    prompt: 'Which AWS service distributes incoming traffic across targets?',
    answer: 'Elastic Load Balancing',
    roomId: 'greenhouse',
    createdAt: CREATED_AT,
  },

  // Crypt — security and messaging
  {
    id: 'fact-iam',
    prompt: 'Which AWS service manages users, groups, and permissions?',
    answer: 'AWS IAM',
    roomId: 'crypt',
    createdAt: CREATED_AT,
  },
  {
    id: 'fact-kms',
    prompt: 'Which AWS service creates and controls encryption keys?',
    answer: 'AWS KMS',
    roomId: 'crypt',
    createdAt: CREATED_AT,
  },
  {
    id: 'fact-sqs',
    prompt: 'Which AWS service is a fully managed message queue?',
    answer: 'Amazon SQS',
    roomId: 'crypt',
    createdAt: CREATED_AT,
  },
];

export const STARTER_DECK: Deck = {
  name: 'Cloud Basics',
  description: 'AWS fundamentals: regions, storage, compute, networking, operations, and security.',
  facts: STARTER_FACTS,
  createdAt: CREATED_AT,
};

export const ROOMS = [
  { id: 'lobby' as const, name: 'Lobby', description: 'Core cloud concepts' },
  { id: 'library' as const, name: 'Library', description: 'Storage and data services' },
  { id: 'kitchen' as const, name: 'Kitchen', description: 'Compute services' },
  { id: 'tower' as const, name: 'Tower', description: 'Networking and delivery' },
  { id: 'greenhouse' as const, name: 'Greenhouse', description: 'Operations and infrastructure' },
  { id: 'crypt' as const, name: 'Crypt', description: 'Security and messaging' },
];
