class ProductCache{
  constructor(){
    this.cache = null;
  }

  set(products){
    this.cache = products;
  }

  get(){
    return this.cache;
  }

  clear(){
    this.cache = null;
  }

  invalidate(){
    this.clear();
  }
  getInfo(){
    return {
      hasCache: !!this.cache,
      productCount: this.cache ? this.cache.length : 0,
    }
  }
}

module.exports = new ProductCache();