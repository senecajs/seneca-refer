/* Copyright © 2022 Seneca Project Contributors, MIT License. */

import { describe, test } from 'node:test'
import assert from 'node:assert/strict'

import Seneca from 'seneca'
import SenecaMsgTest from 'seneca-msg-test'
// import { Maintain } from '@seneca/maintain'

import ReferDoc from '../src/refer-doc'
import Refer from '../src/refer'

import BasicMessages from './basic.messages'
import ManyMessages from './many.messages'
import ConflictMessages from './conflict.messages'
import InviteMessages from './invite.messages'


describe('refer', () => {
  test('happy', async () => {
    assert.notEqual(ReferDoc, undefined)
    const seneca = Seneca({ legacy: false })
      .test()
      .use('@seneca/entity')
      .use(Refer)
    await seneca.ready()
  })


  test('gen', async () => {
    const seneca = Seneca({ legacy: false })
      .test()
      .use('@seneca/entity')
      .use(Refer)
    await seneca.ready()

    let genToken = seneca.export('refer/genToken')
    let genCode = seneca.export('refer/genCode')

    assert.equal(genToken().length, 16)
    assert.equal(genCode().length, 6)
  })


  test('basic.messages', async () => {
    const seneca = await makeSeneca()
    await SenecaMsgTest(seneca, BasicMessages)()
  })


  test('many.messages', async () => {
    const seneca = await makeSeneca()
    await SenecaMsgTest(seneca, ManyMessages)()
  })


  test('conflict.messages', async () => {
    const seneca = await makeSeneca()
    await SenecaMsgTest(seneca, ConflictMessages)()
  })


  test('invite.messages', async () => {
    const seneca = await makeSeneca()
    await SenecaMsgTest(seneca, InviteMessages)()
  })


  // test('maintain', Maintain)
})


async function makeSeneca() {
  const seneca = Seneca({ legacy: false })
    .test()
    .use('@seneca/entity')
    .use('@seneca/entity-util', { when: { active: true } })

  await makeBasicRules(seneca)

  seneca.use(Refer)

  await makeMockActions(seneca)

  await seneca.ready()

  // print all message patterns
  // console.log(seneca.list())

  return seneca
}

async function makeBasicRules(seneca: any) {
  await seneca.entity('refer/rule').save$({
    ent: 'refer/occur',
    cmd: 'save',
    where: { kind: 'create' },
    call: [
      {
        sys: 'email',
        send: 'email',
        fromaddr: '`config:sender.invite.email`',
        subject: '`config:sender.invite.subject`',
        toaddr: '`occur:sender.invite.subject`',
        code: 'invite',
        kind: 'refer',
      },
    ],
  })

  await seneca.entity('refer/rule').save$({
    ent: 'refer/occur',
    cmd: 'save',
    where: { kind: 'accept' },
    call: [
      {
        kind: 'accept',
        award: 'incr',
        field: 'count',
        give: 'award',
        biz: 'refer',
      },
    ],
  })

  await seneca.entity('refer/rule').save$({
    ent: 'refer/occur',
    cmd: 'save',
    where: { kind: 'lost' },
    call: [
      {
        lost: 'entry',
        biz: 'refer',
      },
    ],
  })
}

async function makeMockActions(seneca: any) {
  seneca.message('sys:email,send:email', async function(this: any, msg: any) {
    this.entity('mock/email').save$({
      toaddr: msg.toaddr,
      fromaddr: msg.fromaddr,
      subject: msg.subject,
      kind: msg.kind,
      code: msg.code,
      what: 'sent',
    })
  })
}
