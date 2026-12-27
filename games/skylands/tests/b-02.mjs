import test from 'node:test'
import { validate } from './blender-assets.mjs'
test('树木双精度、花草、山石和晶簇', () =>
  validate(
    'nature',
    'pine plum ginkgo pineFar plumFar ginkgoFar grass flowers rock crystal',
  ))
