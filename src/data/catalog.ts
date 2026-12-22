import type { Book, BookStatus, CatalogData, Chapter, CourseType, Edition, NodeLinks, Term } from '../types'
import { knowledgePool } from './knowledge'

type Outline = Array<[title: string, sections: string[]]>

function chapters(bookId: string, outline: Outline): Chapter[] {
  return outline.map(([title, sectionTitles], index) => {
    const id = `${bookId}-c${index + 1}`
    return {
      id, title, entryOrder: index + 1,
      sections: sectionTitles.map((section, i) => ({ id: `${id}-s${i + 1}`, title: section, entryOrder: i + 1 })),
    }
  })
}

const math2015: Edition = { id: 'hs-math-a-2015', stage: '高中', subject: '数学', name: '人教A版', year: 2015 }
const math2012: Edition = { ...math2015, id: 'hs-math-a-2012', year: 2012 }
const physics: Edition = { id: 'hs-physics-2019', stage: '高中', subject: '物理', name: '人教版', year: 2019 }
const chemistry: Edition = { id: 'hs-chemistry-2019', stage: '高中', subject: '化学', name: '人教版', year: 2019 }
const english: Edition = { id: 'hs-english-2019', stage: '高中', subject: '英语', name: '人教版', year: 2019 }
const primaryMath: Edition = { id: 'ps-math-2014', stage: '小学', subject: '数学', name: '人教版', year: 2014 }
const primaryChinese: Edition = { id: 'ps-chinese-2019', stage: '小学', subject: '语文', name: '统编版', year: 2019 }
const middleMath: Edition = { id: 'ms-math-2019', stage: '初中', subject: '数学', name: '人教版', year: 2019 }
const middleMath2024: Edition = { ...middleMath, id: 'ms-math-2024', year: 2024 }
const middlePhysics: Edition = { id: 'ms-physics-2012', stage: '初中', subject: '物理', name: '人教版', year: 2012 }

function highBook(
  edition: Edition, key: string, courseType: CourseType | '选择性必修', volume: string, outline: Outline,
  updatedAt = '2026-12-16', status: BookStatus = '上线',
): Book {
  const id = `${edition.id}-${key}`
  return {
    id, editionId: edition.id, stage: edition.stage, subject: edition.subject, courseType: courseType === '必修' ? '必修' : '选修', volume: courseType + volume,
    status, updatedAt, chapters: chapters(id, outline),
  }
}

function gradeBook(edition: Edition, key: string, grade: string, term: Term, outline: Outline): Book {
  const id = `${edition.id}-${key}`
  return {
    id, editionId: edition.id, stage: edition.stage, subject: edition.subject, grade, term, volume: '',
    status: '上线', updatedAt: '2026-12-12', chapters: chapters(id, outline),
  }
}

// 截图中的版本与册名用于演示，章节节选不作为教材导入源。
export const seedCatalog: CatalogData = {
  editions: [math2015, math2012, physics, chemistry, english, primaryMath, primaryChinese, middleMath, middleMath2024, middlePhysics],
  books: [
    highBook(math2015, 'req-1', '必修', '第一册', [
      ['集合与常用逻辑用语', ['集合的概念', '集合间的基本关系', '集合的基本运算', '充分条件与必要条件', '全称量词与存在量词']],
      ['一元二次函数、方程和不等式', ['等式性质与不等式性质', '基本不等式', '二次函数与一元二次方程、不等式']],
      ['函数的概念与性质', ['函数的概念及其表示', '函数的基本性质', '幂函数', '函数的应用（一）']],
      ['指数函数与对数函数', ['指数', '指数函数', '对数', '对数函数', '函数的应用（二）']],
      ['三角函数', ['任意角和弧度制', '三角函数的概念', '诱导公式', '三角函数的图象与性质', '三角恒等变换', '函数 y = A sin(ωx + φ)', '三角函数的应用']],
    ], '2026-12-18'),
    highBook(math2015, 'req-2', '必修', '第二册', [
      ['平面向量及其应用', ['平面向量的概念', '平面向量的运算', '平面向量的应用']],
      ['复数', ['复数的概念', '复数的四则运算']],
      ['立体几何初步', ['基本立体图形', '直线、平面平行的判定与性质', '直线、平面垂直的判定与性质']],
      ['统计', ['随机抽样', '用样本估计总体']],
      ['概率', ['随机事件与概率', '事件的相互独立性']],
    ]),
    highBook(math2015, 'sel-2', '选择性必修', '第二册', [
      ['数列', ['数列的概念', '等差数列', '等比数列']],
      ['一元函数的导数及其应用', ['导数的概念及其意义', '导数的运算', '导数在研究函数中的应用']],
    ]),
    highBook(math2015, 'sel-3', '选择性必修', '第三册', [
      ['计数原理', ['分类加法计数原理与分步乘法计数原理', '排列与组合', '二项式定理']],
      ['随机变量及其分布', ['离散型随机变量及其分布列', '正态分布']],
      ['成对数据的统计分析', ['成对数据的统计相关性', '一元线性回归模型']],
    ]),
    highBook(math2015, 'sel-1', '选择性必修', '第一册', [
      ['空间向量与立体几何', ['空间向量及其运算', '空间向量基本定理']],
      ['直线和圆的方程', ['直线的倾斜角与斜率', '直线的方程', '圆的方程']],
      ['圆锥曲线的方程', ['椭圆', '双曲线', '抛物线']],
    ]),
    highBook(math2012, 'req-3', '必修', '第三册', [
      ['算法初步', ['算法与程序框图', '基本算法语句']], ['统计', ['随机抽样', '用样本估计总体']], ['概率', ['随机事件的概率']],
    ]),
    highBook(math2012, 'req-4', '必修', '第四册', [
      ['三角函数', ['任意角和弧度制', '三角函数的图象与性质']], ['平面向量', ['平面向量的线性运算']], ['三角恒等变换', ['两角和与差的三角函数']],
    ]),
    highBook(math2012, 'req-5', '必修', '第五册', [
      ['解三角形', ['正弦定理和余弦定理']], ['数列', ['等差数列与等比数列']], ['不等式', ['一元二次不等式及其解法']],
    ]),
    highBook(math2012, 'opt-1-1', '选修', '1-1', [
      ['常用逻辑用语', ['命题及其关系']], ['圆锥曲线与方程', ['椭圆', '双曲线']], ['导数及其应用', ['导数的概念']],
    ]),
    highBook(math2012, 'opt-1-2', '选修', '1-2', [
      ['统计案例', ['回归分析的基本思想及其初步应用']], ['推理与证明', ['合情推理与演绎推理']],
    ]),
    highBook(math2012, 'opt-2-1', '选修', '2-1', [
      ['常用逻辑用语', ['简单的逻辑联结词']], ['圆锥曲线与方程', ['抛物线']], ['空间向量与立体几何', ['空间向量及其运算']],
    ]),
    highBook(math2012, 'opt-2-2', '选修', '2-2', [
      ['导数及其应用', ['导数的计算']], ['推理与证明', ['直接证明与间接证明']], ['数系的扩充与复数的引入', ['复数代数形式的四则运算']],
    ]),
    highBook(physics, 'req-1', '必修', '第一册', [
      ['运动的描述', ['质点 参考系', '时间 位移', '位置变化快慢的描述——速度']],
      ['匀变速直线运动的研究', ['实验：探究小车速度随时间变化的规律', '自由落体运动']],
      ['相互作用——力', ['重力与弹力', '摩擦力', '牛顿第三定律']],
      ['运动和力的关系', ['牛顿第一定律', '牛顿第二定律']],
    ]),
    highBook(physics, 'req-2', '必修', '第二册', [
      ['抛体运动', ['曲线运动', '平抛运动']], ['圆周运动', ['向心加速度', '向心力']], ['万有引力与宇宙航行', ['万有引力定律']], ['机械能守恒定律', ['功与功率', '动能和动能定理']],
    ]),
    highBook(physics, 'req-3', '必修', '第三册', [
      ['静电场及其应用', ['电荷', '库仑定律']], ['静电场中的能量', ['电势能和电势']], ['电路及其应用', ['导体的电阻']],
    ]),
    highBook(physics, 'sel-1', '选择性必修', '第一册', [['动量守恒定律', ['动量', '动量定理']], ['机械振动', ['简谐运动']]]),
    highBook(physics, 'sel-2', '选择性必修', '第二册', [['安培力与洛伦兹力', ['磁场对通电导线的作用力']], ['电磁感应', ['楞次定律']]]),
    highBook(physics, 'sel-3', '选择性必修', '第三册', [['分子动理论', ['分子运动', '分子动能和分子势能']], ['气体、固体和液体', ['温度和温标']]], '2026-12-10', '草稿'),
    highBook(chemistry, 'req-1', '必修', '第一册', [['物质及其变化', ['物质的分类及转化', '离子反应', '氧化还原反应']], ['海水中的重要元素——钠和氯', ['钠及其化合物', '氯及其化合物']]]),
    highBook(chemistry, 'req-2', '必修', '第二册', [['化工生产中的重要非金属元素', ['硫及其化合物', '氮及其化合物']], ['化学反应与能量', ['化学反应与能量变化']]]),
    highBook(chemistry, 'sel-1', '选择性必修', '第一册', [['化学反应的热效应', ['反应热', '反应热的计算']], ['化学反应速率与化学平衡', ['化学反应速率', '化学平衡']]]),
    highBook(chemistry, 'sel-2', '选择性必修', '第二册', [['原子结构与性质', ['原子结构', '原子结构与元素的性质']], ['分子结构与性质', ['共价键']]]),
    highBook(chemistry, 'sel-3', '选择性必修', '第三册', [['有机化合物的结构特点与研究方法', ['有机化合物的结构特点']], ['烃', ['烷烃', '烯烃和炔烃']]]),
    highBook(english, 'req-1', '必修', '第一册', [['Teenage Life', ['Listening and Speaking', 'Reading and Thinking']], ['Travelling Around', ['Listening and Speaking', 'Reading for Writing']], ['Sports and Fitness', ['Reading and Thinking']]]),
    highBook(english, 'req-2', '必修', '第二册', [['Cultural Heritage', ['Listening and Speaking', 'Reading and Thinking']], ['Wildlife Protection', ['Reading for Writing']]]),
    highBook(english, 'req-3', '必修', '第三册', [['Festivals and Celebrations', ['Listening and Speaking', 'Reading and Thinking']], ['Morals and Virtues', ['Reading for Writing']]]),
    gradeBook(primaryMath, '3a', '三年级', '上册', [['时、分、秒', ['秒的认识', '时间的计算']], ['万以内的加法和减法（一）', ['口算两位数加、减两位数']], ['测量', ['毫米、分米的认识']]]),
    gradeBook(primaryMath, '3b', '三年级', '下册', [['位置与方向（一）', ['认识东、南、西、北']], ['除数是一位数的除法', ['口算除法', '笔算除法']]]),
    gradeBook(primaryChinese, '3a', '三年级', '上册', [['校园生活', ['阅读理解', '习作']], ['金秋时节', ['古诗阅读', '词句积累']]]),
    { ...gradeBook(middleMath, '7a', '七年级', '上册', [
      ['有理数', ['正数和负数', '有理数', '有理数的加减法', '有理数的乘除法', '有理数的乘方']],
      ['整式的加减', ['整式', '整式的加减']], ['一元一次方程', ['从算式到方程']], ['几何图形初步', ['几何图形', '直线、射线、线段', '角']],
    ]), sourceTitle: '初一上册' },
    { ...gradeBook(middleMath, '7b', '七年级', '下册', [['相交线与平行线', ['相交线', '平行线及其判定']], ['实数', ['平方根', '立方根']], ['平面直角坐标系', ['坐标方法的简单应用']]]), sourceTitle: '初一下册' },
    gradeBook(middleMath2024, '7a', '七年级', '上册', [['有理数', ['正数和负数', '有理数及其大小比较']], ['有理数的运算', ['有理数的加法与减法', '有理数的乘法与除法']], ['代数式', ['代数式', '代数式的值']]]),
    gradeBook(middleMath2024, '7b', '七年级', '下册', [['相交线与平行线', ['相交线', '平行线及其判定']], ['实数', ['平方根', '立方根']], ['平面直角坐标系', ['平面直角坐标系']]]),
    gradeBook(middlePhysics, '8a', '八年级', '上册', [['机械运动', ['长度和时间的测量', '运动的描述']], ['声现象', ['声音的产生与传播', '声音的特性']]]),
  ],
}

// 手工选择的示例关联，只用于对应的样例节点。
for (const bookId of [
  'hs-math-a-2015-req-1', 'hs-physics-2019-req-1', 'hs-chemistry-2019-req-1',
  'hs-english-2019-req-1', 'ps-math-2014-3a', 'ps-chinese-2019-3a', 'ms-math-2019-7a', 'ms-physics-2012-8a',
]) {
  const book = seedCatalog.books.find(item => item.id === bookId)!
  const chapter = book.chapters[0]
  const section = chapter.sections[0]
  const points = knowledgePool(book.stage, book.subject)
  const links: NodeLinks = {
    知识点: points.slice(0, 3),
    试卷: [{ id: 'P-' + section.id, name: chapter.title + '单元检测', status: '上线' }],
    题单: [{ id: 'L-' + section.id, name: section.title + '同步练习', status: '上线' }],
  }
  chapter.links = { 知识点: points.slice(0, 4) }
  section.links = links
  section.hours = 2
}
