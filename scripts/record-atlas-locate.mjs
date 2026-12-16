import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.LIF_PREVIEW||'http://127.0.0.1:4195/Learningisfun/';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
const ctx=await browser.newContext({viewport:{width:412,height:915},hasTouch:true,reducedMotion:'reduce',recordVideo:{dir:await mkdtemp(join(tmpdir(),'atlas-demo-')),size:{width:412,height:915}}});
try{const page=await ctx.newPage();await page.goto(base+'#/practice/atlas/china');await page.getByLabel('Practice mode').selectOption('locate');
 await page.getByRole('button',{name:'Location 2',exact:true}).locator('rect').tap();await page.getByText('Try another location').waitFor();await page.waitForTimeout(800);
 await page.getByRole('button',{name:'Location 1',exact:true}).locator('rect').tap();await page.locator('.target-word').getByText('四川省').waitFor();await page.locator('.language-answer summary').click();await page.waitForTimeout(1500);
 assert(await page.getByText(/Administrative centre · 成都/).isVisible());const video=page.video();await page.close();await video.saveAs('docs/design/generated-cards/locate-sichuan.webm');}finally{await ctx.close();await browser.close();}
